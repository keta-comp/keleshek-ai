import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useLocale, useT, formatDayMonth } from '@/i18n';
import { fetchHome, type MobileHome } from '~/lib/gamify';
import { fetchContinueLearning } from '~/lib/courses';
import { useSession } from '~/lib/session';
import { readOnboarded } from '~/lib/onboarding';
import { Card, GradientCard, LanguageChip, Progress } from '~/components/ui';
import { WEEKDAYS, clayCard, colors, font, radius, space, clay } from '~/lib/theme';
import LOGO from '~assets/brand/logo.png';

function initials(name: string | null | undefined, email: string | null | undefined) {
  const source = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (source.length >= 2) return (source[0][0] + source[1][0]).toUpperCase();
  if (source.length === 1) return source[0].slice(0, 2).toUpperCase();
  return (email ?? '?').slice(0, 2).toUpperCase();
}

function Tile({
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
    <Pressable onPress={onPress} style={({ pressed }) => [{ opacity: pressed ? 0.93 : 1 }]}>
      <View style={[clayCard, { padding: space.md, gap: 6, flex: 1 }]}>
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
        <Text style={[font.h3, { fontSize: 14 }]}>{label}</Text>
        <Text style={font.tiny}>{hint}</Text>
      </View>
    </Pressable>
  );
}

export default function HomeScreen() {
  const t = useT();
  const locale = useLocale();
  const profile = useSession(state => state.profile);
  const user = useSession(state => state.user);
  const [home, setHome] = useState<MobileHome | null>(null);
  const [course, setCourse] = useState<{ title: string; percent: number; nextTitle: string | null; id: string } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [data, cont] = await Promise.all([
      fetchHome(),
      user ? fetchContinueLearning(user.id) : Promise.resolve(null),
    ]);
    setHome(data);
    setCourse(cont ? { id: cont.course.id, title: cont.course.title, percent: cont.percent, nextTitle: cont.nextTitle } : null);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  if (!readOnboarded()) return <Redirect href="/onboarding" />;

  const firstName = (profile?.full_name ?? '').trim().split(/\s+/)[0];
  const now = new Date();
  const weekday = (WEEKDAYS[locale] ?? WEEKDAYS.uz)[now.getDay()];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={{ padding: space.xl, paddingBottom: 40, gap: space.lg }}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} tintColor={colors.violet600} />}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        {/* Til — yuqori chapda: hisob yaratgandan keyin ham almashtirish oson bo'lsin. */}
        <LanguageChip />
        <Image source={LOGO} style={{ width: 30, height: 30, borderRadius: 9 }} contentFit="contain" />
        <View>
          <Text style={{ fontSize: 13.5, fontWeight: '900', color: colors.ink, letterSpacing: 0.3 }}>
            KELESHEK
          </Text>
          <Text style={{ fontSize: 9, fontWeight: '800', color: colors.violet600, letterSpacing: 2.4 }}>
            AI
          </Text>
        </View>
        <View style={{ flex: 1 }} />
        <Pressable onPress={() => router.push('/notifications')} hitSlop={8}>
          <View>
            <Ionicons name="notifications-outline" size={23} color={colors.inkSoft} />
            {home && home.unread > 0 ? (
              <View
                style={{
                  position: 'absolute',
                  top: -4,
                  right: -6,
                  minWidth: 17,
                  height: 17,
                  paddingHorizontal: 4,
                  borderRadius: 9,
                  backgroundColor: colors.danger,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: 10, fontWeight: '800', color: '#fff' }}>
                  {home.unread > 9 ? '9+' : home.unread}
                </Text>
              </View>
            ) : null}
          </View>
        </Pressable>
        <Pressable onPress={() => router.push('/profile')}>
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: radius.pill,
              backgroundColor: colors.violet600,
              overflow: 'hidden',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {profile?.avatar_url ? (
              <Image source={{ uri: profile.avatar_url }} style={{ width: 36, height: 36 }} contentFit="cover" />
            ) : (
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#fff' }}>
                {initials(profile?.full_name, user?.email)}
              </Text>
            )}
          </View>
        </Pressable>
      </View>

      <View style={{ gap: 2 }}>
        <Text style={font.h1}>{firstName ? `${firstName} 👋` : t('Salom!')}</Text>
        <Text style={font.small}>
          {formatDayMonth(now, locale)} · {weekday}
        </Text>
      </View>

      <Pressable onPress={() => router.push('/challenge')}>
        <GradientCard>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[font.label, { color: 'rgba(255,255,255,0.82)' }]}>{t('Bugungi maqsad')}</Text>
              <Text style={[font.h1, { color: '#fff', fontSize: 22 }]}>
                {home ? `${home.today.done}/${home.today.tasks} ${t('vazifa')}` : '—'}
              </Text>
              <Progress value={home?.today.percent ?? 0} />
              <Text style={[font.tiny, { color: 'rgba(255,255,255,0.8)' }]}>
                {home
                  ? home.today.tasks === 0
                    ? t('Reja tuzilgach bugungi vazifalar shu yerda ko‘rinadi.')
                    : home.today.left > 0
                      ? t('{left} vazifa qoldi', { left: home.today.left })
                      : t('Bugungi vazifalar bajarildi 🎉')
                  : t('Maʼlumotlarni yangilash uchun pastga torting')}
              </Text>
            </View>
            <Ionicons name="trophy" size={30} color="#ffd66b" />
          </View>
        </GradientCard>
      </Pressable>

      <View style={{ flexDirection: 'row', gap: space.md }}>
        <Card style={{ flex: 1, gap: 2, paddingVertical: space.md }}>
          <Text style={[font.h2, { fontSize: 20, color: colors.violet700 }]}>
            {home ? `${home.xp.today}` : '—'}
          </Text>
          <Text style={font.tiny}>{t('Bugungi XP')}</Text>
        </Card>
        <Card style={{ flex: 1, gap: 2, paddingVertical: space.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Text style={[font.h2, { fontSize: 20 }]}>{home ? `${home.streak.current}` : '—'}</Text>
            <Ionicons name="flame" size={16} color={colors.warn} />
          </View>
          <Text style={font.tiny}>{t('Kunlik seriya')}</Text>
        </Card>
        <Card style={{ flex: 1, gap: 2, paddingVertical: space.md }}>
          <Text style={[font.h2, { fontSize: 20 }]}>{home ? `${home.level.current}` : '—'}</Text>
          <Text style={font.tiny}>{t('Daraja')}</Text>
        </Card>
      </View>

      {course ? (
        <Pressable onPress={() => router.push({ pathname: '/course/[id]', params: { id: course.id } })}>
          <Card style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Ionicons name="play-circle-outline" size={19} color={colors.violet600} />
              <Text style={[font.h2, { flex: 1 }]} numberOfLines={1}>
                {t('Davom eting')}
              </Text>
              <Text style={[font.h3, { color: colors.violet700 }]}>{course.percent}%</Text>
            </View>
            <Text style={[font.body, { fontSize: 14 }]} numberOfLines={1}>
              {course.title}
            </Text>
            <Progress value={course.percent} track={colors.canvasAlt} fill={colors.violet600} height={7} />
            {course.nextTitle ? (
              <Text style={font.tiny}>{t('Keyingi dars: {title}', { title: course.nextTitle })}</Text>
            ) : (
              <Text style={font.tiny}>{t('Bu kursdagi barcha darslar yakunlangan.')}</Text>
            )}
          </Card>
        </Pressable>
      ) : null}

      <View style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={font.h2}>{t('Tezkor bo‘limlar')}</Text>
          <Pressable onPress={() => router.push('/discover')} hitSlop={10}>
            <Text style={[font.small, { color: colors.violet600, fontWeight: '700' }]}>{t('Hammasi')}</Text>
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Tile icon="clipboard-outline" label={t('Kasb testi')} hint={t('Mos kasblarni aniqlang')} onPress={() => router.push('/test')} />
          <Tile icon="chatbubbles-outline" label={t('AI mentor')} hint={t('Savolingizni yuboring')} onPress={() => router.push('/mentor')} />
        </View>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Tile icon="game-controller-outline" label={t('Brain Arena')} hint={t('Mini-o‘yinlar va XP')} onPress={() => router.push('/discover')} />
          <Tile icon="map-outline" label={t('Mening rejaim')} hint={t('Bosqichlar va topshiriqlar')} onPress={() => router.push('/roadmap')} />
        </View>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Tile icon="library-outline" label={t('Kurslar')} hint={t('Ustozlarning ochiq kurslari')} onPress={() => router.push('/courses')} />
          <Tile icon="business-outline" label={t('Universitetlar')} hint={t('OTMlar va yo‘nalishlar')} onPress={() => router.push('/universities')} />
        </View>
      </View>

      <Pressable onPress={() => router.push(home?.hasResult ? '/roadmap' : '/test')}>
        <Card style={{ gap: 4 }}>
          <Text style={font.h2}>{t('Tavsiya etamiz')}</Text>
          <Text style={[font.body, { fontSize: 14 }]}>
            {home && !home.hasResult
              ? t('Qiziqishlaringizga mos kasblarni aniqlang.')
              : home && home.goalCareer
                ? t('Maqsadingiz: {career} — rejani davom ettiring.', { career: home.goalCareer })
                : t('Rejangizdagi keyingi qadamni birga ko‘rib chiqamiz.')}
          </Text>
          <Text style={[font.small, { color: colors.violet700, fontWeight: '800' }]}>
            {t('Boshlash')} →
          </Text>
        </Card>
      </Pressable>
    </ScrollView>
  );
}
