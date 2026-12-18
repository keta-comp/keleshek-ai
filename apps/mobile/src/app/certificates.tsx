import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Share, Text, View } from 'react-native';
import { formatDate, useLocale, useT } from '@/i18n';
import { Empty, Header, Loading, Card, Pill } from '~/components/ui';
import { fetchCertificates, verifyUrl, type StudentCertificate } from '~/lib/certificates';
import { useSession } from '~/lib/session';
import { clay, clayCard, colors, font, radius, space } from '~/lib/theme';

export default function CertificatesScreen() {
  const t = useT();
  const locale = useLocale();
  const userId = useSession(state => state.user?.id ?? null);
  const [items, setItems] = useState<StudentCertificate[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetchCertificates(userId);
    setItems(res.items);
    setError(res.error);
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (!userId) return <Empty text={t('Sertifikatlar serverda saqlanadi — ularni ko‘rish uchun tizimga kiring.')} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Header title={t('Sertifikatlarim')} onBack={() => router.back()} />
      {!items ? (
        <Loading label={t('Sertifikatlar yuklanmoqda…')} />
      ) : (
        <View style={{ paddingHorizontal: space.xl, paddingBottom: 40, gap: space.md }}>
          {error ? (
            <Pressable onPress={() => void load()} style={[clayCard, { padding: space.lg, gap: 6 }]}>
              <Text style={[font.h3, { color: colors.warn }]}>{error}</Text>
              <Text style={[font.small, { color: colors.violet700, fontWeight: '800' }]}>{t('Qayta urinish')} →</Text>
            </Pressable>
          ) : null}

          {!error && items.length === 0 ? (
            <Card>
              <Empty
                text={t('Hali sertifikat yo‘q. Bir kursdagi barcha darslar yakunlansa, sertifikat avtomatik beriladi.')}
                icon="ribbon-outline"
              />
            </Card>
          ) : null}

          {items.map(c => (
            <View key={c.id} style={[clayCard, { padding: space.lg, gap: space.sm }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: radius.md,
                    backgroundColor: colors.violet50,
                    boxShadow: clay.chip,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="ribbon" size={19} color={colors.violet600} />
                </View>
                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={[font.h3, { fontSize: 15 }]}>
                    {c.courseTitle ?? t('Kurs o‘chirilgan')}
                  </Text>
                  <Text style={font.tiny}>
                    {c.issuedAt ? formatDate(c.issuedAt, locale) : t('Sana yo‘q')}
                  </Text>
                </View>
                <Pill label={t('Raqam')} tone="violet" />
              </View>

              <Text
                style={{
                  fontSize: 17,
                  fontWeight: '900',
                  letterSpacing: 1.6,
                  color: colors.ink,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {c.number}
              </Text>

              <View style={{ flexDirection: 'row', gap: space.md }}>
                <Pressable
                  onPress={() => void Share.share({ message: c.number })}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}
                >
                  <Ionicons name="copy-outline" size={15} color={colors.violet600} />
                  <Text style={[font.small, { color: colors.violet600, fontWeight: '800' }]}>{t('Nusxa olish')}</Text>
                </Pressable>
                <Pressable
                  onPress={() => void WebBrowser.openBrowserAsync(verifyUrl(c.number)).catch(() => {})}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}
                >
                  <Ionicons name="shield-checkmark-outline" size={15} color={colors.violet600} />
                  <Text style={[font.small, { color: colors.violet600, fontWeight: '800' }]}>{t('Tekshirish')}</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
