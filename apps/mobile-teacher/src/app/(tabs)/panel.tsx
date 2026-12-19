import { router } from 'expo-router';
import { Image } from 'expo-image';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { formatDayMonth, useLocale, useT } from '@/i18n';
import { ActionTile, CourseList, TeachingStats, summarize, useMyCourses } from '~/components/teachingPanels';
import { LanguageChip } from '~/components/ui';
import { useSession } from '~/lib/session';
import { WEEKDAYS, colors, font, space } from '~/lib/theme';
import LOGO from '~assets/brand/logo.png';

/**
 * Ustozning birinchi tabi: salom + sana, umumiy hisob-kitob, tezkor bo'limlar
 * va so'nggi uch kurs. Ro'yxatning o'zi «Kurslarim» tabida — bu yerda
 * sahifani cho'zmaslik uchun faqat oxirgi uchta kartochka ko'rinadi.
 */
export default function TeacherPanelScreen() {
  const t = useT();
  const locale = useLocale();
  const uid = useSession(state => state.user?.id ?? null);
  const profile = useSession(state => state.profile);
  const { courses, error, refreshing, load, onRefresh } = useMyCourses(uid);

  const firstName = (profile?.full_name ?? '').trim().split(/\s+/)[0];
  const now = new Date();
  const weekday = (WEEKDAYS[locale] ?? WEEKDAYS.uz)[now.getDay()];
  const totals = summarize(courses ?? []);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={{ padding: space.xl, paddingBottom: 44, gap: space.lg }}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} tintColor={colors.violet600} />}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <LanguageChip />
        <Image source={LOGO} style={{ width: 30, height: 30, borderRadius: 9 }} contentFit="contain" />
        <View>
          <Text style={{ fontSize: 13.5, fontWeight: '900', color: colors.ink, letterSpacing: 0.3 }}>KELESHEK</Text>
          <Text style={{ fontSize: 9, fontWeight: '800', color: colors.violet600, letterSpacing: 2.4 }}>AI</Text>
        </View>
      </View>

      <View style={{ gap: 2 }}>
        <Text style={font.h1}>{firstName ? t('Salom, {name}! 👋', { name: firstName }) : t('Salom, Ustoz! 👋')}</Text>
        <Text style={font.small}>
          {formatDayMonth(now, locale)} · {weekday}
        </Text>
      </View>

      <TeachingStats totals={totals} />

      <View style={{ gap: space.md }}>
        <Text style={font.h2}>{t('Tezkor bo‘limlar')}</Text>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <ActionTile
            icon="add-circle-outline"
            label={t('Yangi kurs')}
            hint={t('Kurs va darslarni shu yerdan boshqaring')}
            onPress={() => router.push('/teaching/new-course')}
          />
          <ActionTile
            icon="people-outline"
            label={t('Oʻquvchilar')}
            hint={t('Kim qaysi darsgacha yetgani')}
            onPress={() => router.push('/students')}
          />
        </View>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <ActionTile
            icon="paper-plane-outline"
            label={t('Telegram orqali eslatma')}
            hint={t('Oʻquvchilarga kunlik eslatma yuboriladi')}
            onPress={() => router.push('/telegram')}
          />
          <ActionTile
            icon="business-outline"
            label={t('Universitetlar')}
            hint={t('OTMlar va yoʻnalishlar')}
            onPress={() => router.push('/universities')}
          />
        </View>
      </View>

      <View style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={font.h2}>
            {t('Mening kurslarim')}
            {courses?.length ? ` · ${courses.length}` : ''}
          </Text>
          {courses && courses.length > 3 ? (
            <Pressable onPress={() => router.push('/courses')} hitSlop={10}>
              <Text style={[font.small, { color: colors.violet600, fontWeight: '700' }]}>{t('Hammasi')}</Text>
            </Pressable>
          ) : null}
        </View>
        <CourseList
          courses={courses}
          error={error}
          onRetry={() => void load()}
          onOpen={c => router.push({ pathname: '/teaching/course/[id]', params: { id: c.id } })}
          limit={3}
        />
      </View>
    </ScrollView>
  );
}
