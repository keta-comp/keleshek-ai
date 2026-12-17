import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { formatNumber, useT } from '@/i18n';
import { fetchUniversities } from '~/lib/api';
import { APP_VERSION, SITE_URL } from '~/lib/env';
import { useSession } from '~/lib/session';
import { Card, Header } from '~/components/ui';
import { colors, font, radius, space, clay } from '~/lib/theme';
import LOGO from '~assets/brand/logo.png';

function Line({
  icon,
  label,
  value,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  onPress?: () => void;
}) {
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
        <Ionicons name={icon} size={19} color={colors.violet700} />
        <Text style={[font.body, { flex: 1, fontWeight: '600' }]} numberOfLines={1}>
          {label}
        </Text>
        {/* RN'da Text`ning flexShrink`i 0: uzun qiymat (e-pochta) keyingi
            buyruq belgisini ekran tashqarisiga itaradi. */}
        {value ? (
          <Text style={[font.tiny, { flexShrink: 1, textAlign: 'right' }]} numberOfLines={1}>
            {value}
          </Text>
        ) : null}
        {onPress ? <Ionicons name="chevron-forward" size={17} color={colors.faint} /> : null}
      </View>
    </Pressable>
  );
}

export default function AboutScreen() {
  const t = useT();
  const user = useSession(state => state.user);
  const [uniCount, setUniCount] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    void fetchUniversities().then(rows => {
      if (alive) setUniCount(rows.length);
    });
    return () => {
      alive = false;
    };
  }, []);

  const openSite = (path: string) => void WebBrowser.openBrowserAsync(`${SITE_URL}/${path}`).catch(() => {});

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Header title={t('Ilova haqida')} />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: 44, gap: space.lg }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.md }}>
          <View
            style={{
              width: 84,
              height: 84,
              borderRadius: radius.xl,
              overflow: 'hidden',
              backgroundColor: colors.surface,
              boxShadow: clay.raised,
              borderWidth: 1,
              borderColor: colors.line,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Image source={LOGO} style={{ width: 66, height: 66 }} contentFit="contain" />
          </View>
          <Text style={font.h1}>KELESHEK AI</Text>
          <Text style={[font.small, { textAlign: 'center' }]}>
            {t('Kasb tanlash, oʻqish rejasi va AI mentor — bitta ilovada.')}
          </Text>
        </View>

        <Card style={{ paddingHorizontal: 0, paddingVertical: 4 }}>
          <Line icon="call-outline" label={t('Biz bilan bogʻlanish')} onPress={() => openSite('fikr')} />
          <Line icon="document-text-outline" label={t('Foydalanish shartlari')} onPress={() => openSite('shartlar')} />
          <Line icon="shield-checkmark-outline" label={t('Maxfiylik siyosati')} onPress={() => openSite('maxfiylik')} />
          <Line
            icon="business-outline"
            label={t('Universitetlar bazasi')}
            value={uniCount == null ? '—' : t('{n} ta OTM', { n: formatNumber(uniCount) })}
            onPress={() => router.push('/universities')}
          />
          <Line icon="person-circle-outline" label={t('Hisob')} value={user?.email ?? '—'} onPress={() => router.push('/profile')} />
          <Line icon="logo-google" label={t('Kirish usullari')} value="Google · email" />
          <View style={{ height: 1 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingTop: 13 }}>
            <Ionicons name="information-circle-outline" size={19} color={colors.faint} />
            <Text style={[font.small, { flex: 1 }]}>
              {t('Versiya')} {APP_VERSION}
            </Text>
          </View>
        </Card>

        <Text style={[font.tiny, { textAlign: 'center', lineHeight: 17 }]}>
          {t('Tolov tizimi hozircha ishga tushirilmagan — ilovada hech qanday toʻlov olinmaydi.')}
        </Text>
      </ScrollView>
    </View>
  );
}
