import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { formatNumber, useT } from '@/i18n';
import { fetchUniversityById, type UniversityDetail } from '~/lib/api';
import { Card, Empty, Header, Loading, Pill } from '~/components/ui';
import { colors, font, radius, space, clay } from '~/lib/theme';

const DEGREE_LABEL: Record<string, string> = {
  bakalavr: "Bakalavr",
  magistr: 'Magistratura',
  specialist: 'Specialitet',
  assistentura: 'Assistentura',
  boshqa: "Boshqa",
};

const TYPE_LABEL: Record<string, string> = {
  davlat: 'Davlat',
  xususiy: 'Xususiy',
  xorijiy: 'Xorijiy',
};

function money(value: number) {
  return `${formatNumber(value)} so'm`;
}

export default function UniversityDetailScreen() {
  const t = useT();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const [uni, setUni] = useState<UniversityDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    if (!params.id) {
      setLoading(false);
      return;
    }
    void fetchUniversityById(params.id).then(row => {
      if (alive) {
        setUni(row);
        setLoading(false);
      }
    });
    return () => {
      alive = false;
    };
  }, [params.id]);

  if (loading) return <Loading />;
  if (!uni) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <Header title={t('Universitet')} />
        <View style={{ paddingHorizontal: space.xl }}>
          <Card>
            <Empty text={t('Bu universitet maʼlumotlari topilmadi.')} icon="business-outline" />
          </Card>
        </View>
      </View>
    );
  }

  const programs = uni.programs_detail;
  const grants = programs.filter(p => p.has_grant).length;
  const tuition = programs.filter(p => p.tuition_min != null && p.tuition_min > 0);
  const cheapest = tuition.length ? Math.min(...tuition.map(p => p.tuition_min as number)) : null;
  const city = (uni.city ?? uni.region ?? '').trim();

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Header title={t('Universitet')} />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: 44, gap: space.lg }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View
              style={{
                width: 54,
                height: 54,
                borderRadius: radius.md,
                overflow: 'hidden',
                backgroundColor: colors.violet50,
                boxShadow: clay.chip,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {uni.logo ? (
                <Image source={{ uri: uni.logo }} style={{ width: 54, height: 54 }} contentFit="contain" />
              ) : (
                <Text style={{ fontSize: 19, fontWeight: '900', color: colors.violet700 }}>
                  {(uni.short_name ?? uni.name).slice(0, 2).toUpperCase()}
                </Text>
              )}
            </View>
            <Text style={[font.h1, { flex: 1, fontSize: 21 }]}>{uni.name}</Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {city ? <Pill label={city} tone="neutral" /> : null}
            {uni.type ? <Pill label={TYPE_LABEL[uni.type] ?? uni.type} tone="neutral" /> : null}
            {programs.length > 0 ? (
              <Pill label={t('{n} yo‘nalish', { n: programs.length })} tone="violet" />
            ) : null}
            {grants > 0 ? <Pill label={t('{n} ta grantli', { n: grants })} tone="ok" /> : null}
          </View>
        </View>

        {uni.image ? (
          <View style={{ borderRadius: radius.lg, overflow: 'hidden', height: 168, backgroundColor: colors.violet50 }}>
            <Image source={{ uri: uni.image }} style={{ width: '100%', height: '168' }} contentFit="cover" />
          </View>
        ) : null}

        {uni.description ? (
          <Card>
            <Text style={font.h3}>{t('Universitet haqida')}</Text>
            <Text style={[font.body, { marginTop: space.sm, color: colors.muted }]}>{uni.description}</Text>
          </Card>
        ) : null}

        <Card style={{ gap: space.md }}>
          <Text style={font.h3}>{t('Qabul maʼlumotlari')}</Text>
          {[
            {
              label: t('Yo‘nalishlar soni'),
              value: programs.length > 0 ? `${programs.length}` : t('Maʼlumot yoʻq'),
            },
            { label: t('Grantli o‘rinlar'), value: grants > 0 ? `${grants}` : t('Maʼlumot yoʻq') },
            {
              label: t('Eng kam talab narzi'),
              value: cheapest != null ? money(cheapest) : t('Maʼlumot yoʻq'),
            },
            {
              label: t('Til'),
              value: uni.languages_present ? (uni.languages ?? []).join(', ') : t('Maʼlumot yoʻq'),
            },
          ].map(line => (
            <View key={line.label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
              <Text style={[font.small, { color: colors.muted }]}>{line.label}</Text>
              <Text style={[font.small, { fontWeight: '700', color: colors.ink, textAlign: 'right', flexShrink: 1 }]}>
                {line.value}
              </Text>
            </View>
          ))}
        </Card>

        {programs.length > 0 ? (
          <Card style={{ gap: space.sm }}>
            <Text style={font.h3}>{t('Yo‘nalishlar')}</Text>
            <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
              {programs.slice(0, 60).map((p, i) => (
                <View
                  key={`${p.name}-${i}`}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: space.sm,
                    paddingVertical: 10,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.line,
                  }}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[font.small, { color: colors.ink, fontWeight: '600' }]}>{p.name}</Text>
                    <Text style={font.tiny}>
                      {[
                        p.degree_level ? DEGREE_LABEL[p.degree_level] ?? p.degree_level : null,
                        p.duration_years ? t('{n} yil', { n: p.duration_years }) : null,
                        p.has_grant ? t('Grant') : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  </View>
                  {p.tuition_min != null && p.tuition_min > 0 ? (
                    <Text style={[font.tiny, { color: colors.violet700, fontWeight: '800' }]}>
                      {money(p.tuition_min)}
                    </Text>
                  ) : null}
                </View>
              ))}
            </ScrollView>
          </Card>
        ) : (
          <Card>
            <Text style={font.h3}>{t('Bu OTM uchun yo‘nalishlar kiritilmagan')}</Text>
            <Text style={[font.small, { color: colors.muted, marginTop: 4 }]}>
              {t('Ro‘yxat rasmiy manbalardan to‘ldirilmoqda — hozircha bu universitet bo‘yicha dastur ko‘rsatilmaydi.')}
            </Text>
          </Card>
        )}

        {uni.website ? (
          <Pressable
            onPress={() => void WebBrowser.openBrowserAsync(uni.website as string)}
            style={({ pressed }) => [
              { opacity: pressed ? 0.9 : 1 },
              {
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: space.sm,
                height: 50,
                borderRadius: radius.lg,
                borderWidth: 1,
                borderColor: colors.line,
                boxShadow: clay.raised,
                backgroundColor: colors.surface,
              },
            ]}
          >
            <Ionicons name="globe-outline" size={18} color={colors.violet700} />
            <Text style={[font.h3, { color: colors.violet700 }]}>{t('Rasmiy sayt')}</Text>
          </Pressable>
        ) : null}

        <Pressable onPress={() => router.back()} style={{ paddingVertical: space.xs }}>
          <Text style={[font.small, { color: colors.violet700, textAlign: 'center', fontWeight: '700' }]}>
            {t('Boshqa universitetlar')}
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
