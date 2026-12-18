import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Image } from 'expo-image';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { LOCALE_META, useLocale, useT } from '@/i18n';
import { formatGrade } from '@/config/locality';
import { fetchAchievements, syncAchievements } from '~/lib/api';
import { fetchHome, type MobileHome } from '~/lib/gamify';
import { APP_VERSION } from '~/lib/env';
import { useSession } from '~/lib/session';
import { Card, GradientCard, Loading, Pill, Progress } from '~/components/ui';
import { clayCard, colors, font, radius, space, clay, badgeGlyph } from '~/lib/theme';
import MASCOT from '~assets/brand/mascot-greeting.png';

interface Row {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  onPress?: () => void;
}

function InfoRow({ icon, label, value, onPress }: Row) {
  return (
    <Pressable disabled={!onPress} onPress={onPress} style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.md,
          paddingVertical: 13,
          borderBottomWidth: 1,
          borderBottomColor: colors.line,
        }}
      >
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: radius.sm,
            backgroundColor: colors.violet50,
            boxShadow: clay.chip,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name={icon} size={17} color={colors.violet700} />
        </View>
        <Text style={[font.body, { flex: 1, fontWeight: '600' }]}>{label}</Text>
        {value ? <Text style={[font.small, { color: colors.muted }]}>{value}</Text> : null}
        {onPress ? <Ionicons name="chevron-forward" size={17} color={colors.faint} /> : null}
      </View>
    </Pressable>
  );
}

export default function ProfileScreen() {
  const t = useT();
  const locale = useLocale();
  const user = useSession(state => state.user);
  const profile = useSession(state => state.profile);
  const signOut = useSession(state => state.signOut);

  const [home, setHome] = useState<MobileHome | null>(null);
  const [badges, setBadges] = useState<{ earned: Array<{ code: string; earned_at: string }>; meta: Array<{ code: string; title: string; note: string | null; icon: string | null; sort_order: number }> } | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    void (async () => {
      await syncAchievements().catch(() => []);
      const [h, b] = await Promise.all([fetchHome(), fetchAchievements()]);
      setHome(h);
      setBadges(b);
      setLoading(false);
    })();
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const earnedCodes = new Set((badges?.earned ?? []).map(e => e.code));
  const earnedMeta = (badges?.meta ?? []).filter(m => earnedCodes.has(m.code)).slice(0, 8);

  // Panel faqat ustoz/admin uchun: talabaga ko'ringanda bo'sh kurslar ro'yxati
  // chiqardi, chunki `courses` RLS'si `teacher_id = auth.uid()`ni talab qiladi.
  const role = profile?.role ?? '';
  const canTeach = role === 'teacher' || role === 'admin' || role === 'super_admin';

  const rows: Row[] = [
    { icon: 'pulse-outline', label: t('Kasb profili'), onPress: () => router.push('/test/result') },
    { icon: 'sparkles-outline', label: t('AI hisoboti'), onPress: () => router.push('/report') },
    { icon: 'trophy-outline', label: t('Yutuqlar'), value: `${earnedCodes.size}`, onPress: () => router.push('/achievements') },
    { icon: 'notifications-outline', label: t('Bildirishnomalar'), value: home && home.unread > 0 ? `${home.unread}` : undefined, onPress: () => router.push('/notifications') },
    { icon: 'library-outline', label: t('Mening kurslarim'), onPress: () => router.push('/courses') },
    ...(canTeach ? [{ icon: 'easel-outline' as const, label: t('Ustoz paneli'), onPress: () => router.push('/teaching') }] : []),
    { icon: 'ribbon-outline', label: t('Sertifikatlarim'), onPress: () => router.push('/certificates') },
    { icon: 'calendar-outline', label: t('Oylik natija'), onPress: () => router.push('/monthly') },
    { icon: 'paper-plane-outline', label: t('Telegram orqali eslatma'), onPress: () => router.push('/telegram') },
    { icon: 'school-outline', label: t('Universitetlar'), onPress: () => router.push('/universities') },
    { icon: 'globe-outline', label: t('Til'), value: LOCALE_META[locale].endonym, onPress: () => router.push('/settings') },
    { icon: 'lock-closed-outline', label: t('Maxfiylik va shartlar'), onPress: () => router.push('/about') },
    { icon: 'information-circle-outline', label: t('Ilova haqida'), value: `v${APP_VERSION}`, onPress: () => router.push('/about') },
    { icon: 'chatbubble-ellipses-outline', label: t('Fikr va tavsiyalar'), onPress: () => router.push('/feedback') },
  ];

  if (loading) return <Loading />;

  const name = (profile?.full_name ?? '').trim();
  const grade = profile?.grade ? formatGrade(profile.grade) : null;

  const confirmSignOut = () => {
    Alert.alert(t('Chiqish'), t('Hisobdan chiqasizmi?'), [
      { text: t('Bekor qilish'), style: 'cancel' },
      { text: t('Chiqish'), style: 'destructive', onPress: () => void signOut() },
    ]);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={{ padding: space.xl, paddingBottom: 44, gap: space.lg }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
        <Pressable onPress={() => router.push('/settings')} hitSlop={4}>
          {({ pressed }) => (
            <View
              style={{
                width: 62,
                height: 62,
                borderRadius: radius.lg,
                overflow: 'hidden',
                backgroundColor: colors.violet50,
                boxShadow: pressed ? clay.pressed : clay.chip,
                transform: pressed ? [{ translateY: 2 }] : [],
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {profile?.avatar_url ? (
                <Image source={{ uri: profile.avatar_url }} style={{ width: 62, height: 62 }} contentFit="cover" />
              ) : (
                <Image source={MASCOT} style={{ width: 58, height: 58 }} contentFit="cover" />
              )}
            </View>
          )}
        </Pressable>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={font.h1}>{name.length > 0 ? name : t('Talaba')}</Text>
          <Text style={font.small}>
            {grade ? `${grade}${profile?.city ? ` · ${profile.city}` : ''}` : (user?.email ?? '')}
          </Text>
          <Text style={[font.tiny, { color: colors.violet700 }]}>{t('Rasm va ismni sozlash')}</Text>
        </View>
      </View>

      <GradientCard>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <View style={{ gap: 2 }}>
            <Text style={[font.tiny, { color: 'rgba(255,255,255,0.75)' }]}>{t('Jami XP')}</Text>
            <Text style={{ fontSize: 30, fontWeight: '900', color: '#fff', letterSpacing: -0.6 }}>
              {home ? home.xp.total : 0}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 2 }}>
            <Text style={[font.tiny, { color: 'rgba(255,255,255,0.75)' }]}>{t('Daraja')}</Text>
            <Text style={{ fontSize: 20, fontWeight: '900', color: '#fff' }}>{home ? home.level.current : 1}</Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 2 }}>
            <Text style={[font.tiny, { color: 'rgba(255,255,255,0.75)' }]}>{t('Kunlik ketma-ketlik')}</Text>
            <Text style={{ fontSize: 20, fontWeight: '900', color: '#fff' }}>🔥 {home ? home.streak.current : 0}</Text>
          </View>
        </View>
        <View style={{ marginTop: space.lg, gap: 6 }}>
          <Progress value={home ? home.level.progress : 0} />
          <Text style={[font.tiny, { color: 'rgba(255,255,255,0.8)' }]}>
            {home && home.level.next > 0
              ? t('{left} XP keyingi darajagacha', { left: Math.max(0, home.level.next - home.xp.total) })
              : ''}
          </Text>
        </View>
      </GradientCard>

      {earnedMeta.length > 0 ? (
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={font.h3}>{t('So‘nggi yutuqlar')}</Text>
            <Pressable onPress={() => router.push('/achievements')} hitSlop={10}>
              <Text style={[font.small, { color: colors.violet600, fontWeight: '700' }]}>{t('Hammasi')}</Text>
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginTop: space.md, marginHorizontal: -space.lg }}
            contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.sm }}
          >
            {earnedMeta.map(b => (
              <View
                key={b.code}
                style={{
                  width: 116,
                  // `flexShrink: 0` — react-native-web'da sukut qisqaradi va
                  // kartochkalar ustma-ust tushadi; native'da bunday muammo yo'q.
                  flexShrink: 0,
                  borderRadius: radius.md,
                  backgroundColor: colors.violet50,
                  boxShadow: clay.chip,
                  padding: space.md,
                  gap: 4,
                }}
              >
                <Text style={{ fontSize: 22 }}>{badgeGlyph(b.icon)}</Text>
                <Text style={[font.tiny, { color: colors.violet900, fontWeight: '800' }]} numberOfLines={2}>
                  {t(b.title)}
                </Text>
              </View>
            ))}
          </ScrollView>
        </Card>
      ) : null}

      <View style={[clayCard, { paddingHorizontal: space.lg }]}>
        {rows.map(r => (
          <InfoRow key={r.label} {...r} />
        ))}
        <Pressable onPress={confirmSignOut} style={{ paddingVertical: 14 }} hitSlop={6}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: radius.sm,
                backgroundColor: colors.warnSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="log-out-outline" size={17} color={colors.danger} />
            </View>
            <Text style={[font.body, { fontWeight: '700', color: colors.danger }]}>{t('Hisobdan chiqish')}</Text>
          </View>
        </Pressable>
      </View>

      {home && !home.hasRoadmap ? (
        <Card onPress={() => router.push('/test')}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={font.h3}>{t('Hali kasb testi yo‘q')}</Text>
              <Text style={[font.small, { color: colors.muted }]}>
                {t('Testni yechsangiz sizga mos kasb va aniq reja tuziladi.')}
              </Text>
            </View>
            <Pill label={t('Boshlash')} tone="violet" />
          </View>
        </Card>
      ) : null}
    </ScrollView>
  );
}
