import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, Share, Switch, Text, View } from 'react-native';
import { formatDate, useT } from '@/i18n';
import { Card, Empty, Header, Loading, Pill, PrimaryButton } from '~/components/ui';
import {
  HOURS,
  LOCALE_NAMES,
  codeExpired,
  fetchReminderState,
  requestLinkCode,
  startLink,
  updateReminderPrefs,
  type ReminderLocale,
  type ReminderState,
} from '~/lib/reminders';
import { useSession } from '~/lib/session';
import { clay, clayCard, colors, font, radius, space } from '~/lib/theme';

/** Kod hali kiritilmaganda holatni tekshirib turish oralig'i. */
const POLL_MS = 5000;

const hourLabel = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

export default function TelegramScreen() {
  const t = useT();
  const userId = useSession(state => state.user?.id ?? null);
  const [state, setState] = useState<ReminderState | null>(null);
  const [bot, setBot] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetchReminderState();
    setState(res.state);
    setBot(res.botUsername);
    setError(res.error);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  // Foydalanuvchi Telegram'da «Start» bosgach bot javob beradi — sahifa
  // shu juftlikni kuzatadi, qo'lda yangilash shart emas.
  const waiting = Boolean(state && !state.linked && state.pending_code && !codeExpired(state.code_age));
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => void load(), POLL_MS);
    return () => clearInterval(timer);
  }, [waiting, load]);

  const failureText = (code: string | null) =>
    code === 'offline'
      ? t('Server javob bermadi — internet aloqasini tekshirib, qayta urinib ko‘ring.')
      : t('Soʻrov bajarilmadi. Bir oz oʻtib qayta urinib koʻring.');

  async function patch(next: { enabled?: boolean; locale?: ReminderLocale; hour?: number }) {
    setBusy(true);
    setError(null);
    const failure = await updateReminderPrefs(next);
    if (failure) setError(failureText(failure));
    else
      setState(prev =>
        prev
          ? {
              ...prev,
              ...(next.enabled !== undefined ? { enabled: next.enabled } : {}),
              ...(next.hour !== undefined ? { digest_hour: next.hour } : {}),
              ...(next.locale !== undefined ? { locale: next.locale } : {}),
            }
          : prev
      );
    setBusy(false);
  }

  async function askCode() {
    setBusy(true);
    setError(null);
    const res = await requestLinkCode();
    if (res.error) setError(failureText(res.error));
    else if (res.linked) await load();
    else setState(prev => (prev ? { ...prev, pending_code: res.code, code_age: 0 } : prev));
    setBusy(false);
  }

  const link = bot && state?.pending_code ? startLink(bot, state.pending_code) : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Header title={t('Telegram orqali eslatma')} onBack={() => router.back()} />

      {!userId ? (
        <View style={{ padding: space.xl, gap: space.lg }}>
          <Card>
            <Empty text={t('Bu amal uchun tizimga kirish kerak.')} icon="person-outline" />
          </Card>
          <PrimaryButton label={t('Kirish')} onPress={() => router.push('/kirish')} />
        </View>
      ) : loading ? (
        <Loading label={t('Yuklanmoqda…')} />
      ) : !state ? (
        <View style={{ padding: space.xl }}>
          <View style={[clayCard, { padding: space.lg, gap: space.sm }]}>
            <Text style={[font.h3, { color: colors.warn }]}>{t('Telegram eslatmalarini yuklab boʻlmadi')}</Text>
            <Pressable onPress={() => void load()} hitSlop={8}>
              <Text style={[font.small, { color: colors.violet700, fontWeight: '800' }]}>{t('Qayta urinish')} →</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: 44, gap: space.md }}
          showsVerticalScrollIndicator={false}
        >
          <Card style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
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
                <Ionicons name="paper-plane-outline" size={17} color={colors.violet600} />
              </View>
              <Text style={[font.h3, { flex: 1, fontSize: 15 }]}>{t('Telegram orqali eslatma')}</Text>
              {state.linked ? (
                <Pill label={state.enabled ? t('Yoqilgan') : t('Oʻchirilgan')} tone={state.enabled ? 'ok' : 'neutral'} />
              ) : null}
            </View>
            <Text style={font.small}>
              {state.linked
                ? t(
                    'Kunlik vazifalaringizni Telegramʼda eslatib turadi. Bir kunda bitta xabar, vazifa boʻlmasa xabar ham boʻlmaydi.'
                  )
                : t('Botga bir marta «Start» bosing — keyin vaqtni oʻzingiz tanlaysiz. Parol yoki ruxsat kerak emas.')}
            </Text>

            {state.linked ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.md,
                  marginTop: 4,
                  paddingTop: space.md,
                  borderTopWidth: 1,
                  borderTopColor: colors.line,
                }}
              >
                <Text style={[font.body, { flex: 1, fontSize: 14 }]}>{t('Eslatma vaqti')}</Text>
                <Switch
                  value={state.enabled}
                  onValueChange={() => void patch({ enabled: !state.enabled })}
                  disabled={busy}
                  trackColor={{ true: colors.violet400, false: colors.violet200 }}
                  thumbColor={colors.surface}
                />
              </View>
            ) : null}
          </Card>

          {!state.has_roadmap ? (
            <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
              <Ionicons name="time-outline" size={16} color={colors.warn} style={{ marginTop: 1 }} />
              <Text style={[font.small, { color: colors.warn, flex: 1 }]}>
                {t('Eslatma faqat yoʻl xaritasi boʻlgan kunlarda keladi — avval rejani tuzing.')}
              </Text>
            </View>
          ) : null}

          {state.linked ? (
            <>
              <Card style={{ gap: space.md }}>
                <Text style={font.h3}>{t('Xabar tili')}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                  {LOCALE_NAMES.map(item => (
                    <Pill
                      key={item.value}
                      label={item.name}
                      active={state.locale === item.value}
                      onPress={state.locale === item.value ? undefined : () => void patch({ locale: item.value })}
                    />
                  ))}
                </View>
                {bot ? (
                  <Text style={font.tiny}>
                    @{bot}
                    {state.username ? ` · @${state.username}` : ` · ${t('Telegram hisobingiz ulangan')}`}
                    {state.last_digest_at ? ` · ${t('Oxirgi eslatma')} ${formatDate(state.last_digest_at)}` : ''}
                  </Text>
                ) : null}
                <Text style={font.tiny}>{t('Botga /kun, /til yoki /stop deb yozib ham sozlash mumkin.')}</Text>
              </Card>

              <Card style={{ gap: space.md }}>
                <Text style={font.h3}>{t('Eslatma vaqti')}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
                  {HOURS.map(hour => (
                    <Pill
                      key={hour}
                      label={hourLabel(hour)}
                      active={state.digest_hour === hour}
                      onPress={state.digest_hour === hour ? undefined : () => void patch({ hour })}
                    />
                  ))}
                </ScrollView>
              </Card>
            </>
          ) : state.pending_code ? (
            <Card style={{ gap: space.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <Text
                  style={{
                    fontSize: 22,
                    fontWeight: '900',
                    letterSpacing: 3,
                    color: colors.ink,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {state.pending_code}
                </Text>
                <Pressable
                  onPress={() => void Share.share({ message: state.pending_code ?? '' }).catch(() => {})}
                  hitSlop={8}
                  style={{ marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 5 }}
                >
                  <Ionicons name="copy-outline" size={15} color={colors.violet600} />
                  <Text style={[font.small, { color: colors.violet600, fontWeight: '800' }]}>{t('Nusxa olish')}</Text>
                </Pressable>
              </View>
              <Text style={font.tiny}>
                {codeExpired(state.code_age)
                  ? t('Bu kodning muddati oʻtgan — yangisini oling.')
                  : t('Kod 30 daqiqa ichida bir marta ishlaydi va hech kimga koʻrsatilmaydi.')}
              </Text>
              {link ? (
                <PrimaryButton
                  label={t('Telegramʼda ochish')}
                  onPress={() => void Linking.openURL(link).catch(() => setError(failureText('offline')))}
                />
              ) : (
                <Text style={font.tiny}>
                  {t('Bot manzili hozircha aniq emas — kodni @BotFatherʼdagi botning oʻziga yozib yuboring.')}
                </Text>
              )}
              <Pressable onPress={() => void askCode()} disabled={busy} hitSlop={8}>
                <Text style={[font.small, { color: colors.violet700, fontWeight: '800' }]}>
                  {busy ? t('Yuklanmoqda…') : t('Kodni yangilash')}
                </Text>
              </Pressable>
              {waiting ? (
                <Text style={font.tiny}>{t('Telegram’da «Start» bosganingizdan so‘ng shu sahifa o‘zi yangilanadi.')}</Text>
              ) : null}
            </Card>
          ) : (
            <Card style={{ gap: space.md }}>
              <PrimaryButton label={t('Telegram orqali ulash')} onPress={() => void askCode()} loading={busy} />
            </Card>
          )}

          {error ? <Text style={[font.small, { color: colors.danger }]}>{error}</Text> : null}
        </ScrollView>
      )}
    </View>
  );
}
