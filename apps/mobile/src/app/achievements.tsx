import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { formatDate, useT } from '@/i18n';
import { fetchAchievements, syncAchievements } from '~/lib/api';
import { Card, Empty, GradientCard, Header, Loading } from '~/components/ui';
import { colors, font, radius, space, clay, badgeGlyph } from '~/lib/theme';

interface Meta {
  code: string;
  title: string;
  note: string | null;
  icon: string | null;
  sort_order: number;
}

export default function AchievementsScreen() {
  const t = useT();
  const [earned, setEarned] = useState<Array<{ code: string; earned_at: string }>>([]);
  const [meta, setMeta] = useState<Meta[]>([]);
  const [busy, setBusy] = useState(true);

  const load = useCallback(() => {
    void (async () => {
      await syncAchievements().catch(() => []);
      const res = await fetchAchievements();
      setEarned(res.earned);
      setMeta(res.meta as unknown as Meta[]);
      setBusy(false);
    })();
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (busy) return <Loading />;

  const earnedMap = new Map(earned.map(e => [e.code, e.earned_at]));
  const locked = meta.filter(m => !earnedMap.has(m.code));

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Header title={t('Yutuqlar')} subtitle={t('Bajarilgan vazifalar asosida avtomatik beriladi')} />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: 44, gap: space.md }}
        showsVerticalScrollIndicator={false}
      >
        <GradientCard>
          <Text style={[font.tiny, { color: 'rgba(255,255,255,0.8)' }]}>{t('Olingan yutuqlar')}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm, marginTop: 2 }}>
            <Text style={{ fontSize: 32, fontWeight: '900', color: '#fff' }}>{earned.length}</Text>
            {meta.length > 0 ? (
              <Text style={{ fontSize: 15, fontWeight: '700', color: 'rgba(255,255,255,0.8)' }}>
                / {meta.length}
              </Text>
            ) : null}
          </View>
        </GradientCard>

        {earned.length === 0 && locked.length === 0 ? (
          <Card>
            <Empty
              text={t('Yutuq katalogi hali toʻldirilmagan.')}
              icon="trophy-outline"
            />
          </Card>
        ) : null}

        {meta
          .filter(m => earnedMap.has(m.code))
          .map(m => (
            <Card key={m.code} style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start' }}>
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: radius.md,
                  backgroundColor: colors.okSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: 21 }}>{badgeGlyph(m.icon)}</Text>
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={font.h3}>{t(m.title)}</Text>
                {m.note ? <Text style={[font.small, { color: colors.muted }]}>{t(m.note)}</Text> : null}
                <Text style={font.tiny}>
                  {t('Sana')}: {formatDate(earnedMap.get(m.code) ?? '')}
                </Text>
              </View>
              <Ionicons name="checkmark-circle" size={20} color={colors.ok} />
            </Card>
          ))}

        {locked.length > 0 ? (
          <>
            <Text style={[font.h2, { marginTop: space.sm }]}>{t('Ochilmagan')}</Text>
            {locked.map(m => (
              <View
                key={m.code}
                style={{
                  flexDirection: 'row',
                  gap: space.md,
                  alignItems: 'center',
                  borderRadius: radius.lg,
                  borderWidth: 1,
                  borderColor: colors.line,
                  boxShadow: clay.raised,
                  backgroundColor: colors.surface,
                  padding: space.lg,
                  opacity: 0.75,
                }}
              >
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: radius.md,
                    backgroundColor: colors.canvasAlt,
                    boxShadow: clay.groove,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="lock-closed" size={19} color={colors.faint} />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={[font.h3, { fontSize: 15 }]}>{t(m.title)}</Text>
                  {m.note ? <Text style={font.tiny}>{t(m.note)}</Text> : null}
                </View>
              </View>
            ))}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}
