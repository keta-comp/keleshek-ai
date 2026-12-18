import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, Text, View } from 'react-native';
import { formatDateTime, useT } from '@/i18n';
import { Card, Empty, Header, Loading, Pill, PrimaryButton } from '~/components/ui';
import {
  KIND_HINT,
  KIND_LABEL,
  STATUS_LABEL,
  errorText,
  fetchMyFeedback,
  sendFeedback,
  type FeedbackItem,
  type FeedbackKind,
} from '~/lib/feedback';
import { useSession } from '~/lib/session';
import { clay, clayCard, colors, font, radius, space } from '~/lib/theme';

const MIN_LEN = 10;
const MAX_LEN = 2000;
const KINDS: FeedbackKind[] = ['fikr', 'tavsiya', 'xato'];

export default function FeedbackScreen() {
  const t = useT();
  const userId = useSession(state => state.user?.id ?? null);
  const [kind, setKind] = useState<FeedbackKind>('fikr');
  const [text, setText] = useState('');
  const [rows, setRows] = useState<FeedbackItem[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'good' | 'bad'; text: string } | null>(null);

  const load = useCallback(async () => {
    const res = await fetchMyFeedback(userId);
    setRows(res.items);
    setListError(res.error);
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (!userId) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <Header title={t('Fikr va tavsiyalar')} onBack={() => router.back()} />
        <View style={{ padding: space.xl, gap: space.lg }}>
          <Card>
            <Empty
              text={t('Murojaat profilingizga bog‘lanadi — shunda javob sizga yetib boradi.')}
              icon="person-outline"
            />
          </Card>
          <PrimaryButton label={t('Kirish')} onPress={() => router.push('/kirish')} />
        </View>
      </View>
    );
  }

  const trimmed = text.trim();
  const send = async () => {
    if (trimmed.length < MIN_LEN || sending) return;
    setSending(true);
    setNotice(null);
    const res = await sendFeedback(kind, trimmed, '/fikr');
    setSending(false);
    if (!res.ok) {
      setNotice({ tone: 'bad', text: errorText(res.error) });
      return;
    }
    setText('');
    setNotice({ tone: 'good', text: t('Murojaatingiz qabul qilindi. Quyida holatini kuzatishingiz mumkin.') });
    void load();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Header title={t('Fikr va tavsiyalar')} onBack={() => router.back()} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: space.xl, paddingBottom: 44, gap: space.lg }}
          showsVerticalScrollIndicator={false}
        >
          <View style={[clayCard, { padding: space.lg, gap: space.md }]}>
            <Text style={font.h3}>{t('Murojaatingizni yozing')}</Text>
            <Text style={[font.small, { color: colors.muted }]}>
              {t('Matn jamoaga yetib boradi va quyidagi ro‘yxatda saqlanadi.')}
            </Text>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {KINDS.map(k => (
                <Pill key={k} label={t(KIND_LABEL[k])} active={kind === k} onPress={() => setKind(k)} />
              ))}
            </View>
            <Text style={[font.tiny, { color: colors.muted }]}>{t(KIND_HINT[kind])}</Text>

            <TextInput
              value={text}
              onChangeText={setText}
              multiline
              maxLength={MAX_LEN + 200}
              placeholder={t('Masalan: reja sahifasida keyingi hafta qaysi kundaligi ko‘rinmaydi…')}
              placeholderTextColor={colors.faint}
              textAlignVertical="top"
              style={{
                minHeight: 118,
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: clay.edge,
                backgroundColor: colors.surface,
                padding: space.md,
                fontSize: 15,
                color: colors.ink,
              }}
            />

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <View style={{ flex: 1, maxWidth: '62%' }}>
                <PrimaryButton
                  label={sending ? t('Yuborilmoqda…') : t('Yuborish')}
                  loading={sending}
                  disabled={trimmed.length < MIN_LEN}
                  onPress={() => void send()}
                />
              </View>
              {trimmed.length > 0 ? (
                <Text
                  style={[
                    font.tiny,
                    {
                      color:
                        trimmed.length > MAX_LEN ? colors.danger : trimmed.length < MIN_LEN ? colors.warn : colors.muted,
                    },
                  ]}
                >
                  {trimmed.length < MIN_LEN
                    ? t('Kamida {n} ta belgi', { n: MIN_LEN - trimmed.length })
                    : trimmed.length > MAX_LEN
                      ? t('{n} belgidan ortiqcha', { n: trimmed.length - MAX_LEN })
                      : `${trimmed.length} / ${MAX_LEN}`}
                </Text>
              ) : null}
            </View>

            {notice ? (
              <View
                style={{
                  flexDirection: 'row',
                  gap: space.sm,
                  borderRadius: radius.md,
                  padding: space.md,
                  backgroundColor: notice.tone === 'good' ? colors.okSoft : colors.warnSoft,
                }}
              >
                <Ionicons
                  name={notice.tone === 'good' ? 'checkmark-circle-outline' : 'alert-circle-outline'}
                  size={16}
                  color={notice.tone === 'good' ? colors.ok : colors.danger}
                />
                <Text style={[font.small, { flex: 1, color: notice.tone === 'good' ? colors.ok : colors.danger }]}>
                  {notice.text}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={{ gap: space.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={font.h3}>
                {t('Mening murojaatlarim')}
                {rows && rows.length > 0 ? ` · ${rows.length}` : ''}
              </Text>
              <Pressable onPress={() => void load()} hitSlop={10}>
                <Text style={[font.small, { color: colors.violet600, fontWeight: '800' }]}>{t('Yangilash')}</Text>
              </Pressable>
            </View>

            {!rows ? (
              <Loading label={t('Murojaatlar yuklanmoqda...')} />
            ) : listError ? (
              <Pressable onPress={() => void load()} style={[clayCard, { padding: space.lg, gap: 6 }]}>
                <Text style={[font.h3, { color: colors.warn }]}>{listError}</Text>
                <Text style={[font.small, { color: colors.violet700, fontWeight: '800' }]}>{t('Qayta urinish')} →</Text>
              </Pressable>
            ) : rows.length === 0 ? (
              <Card>
                <Empty
                  text={t('Yuqoridagi maydonga fikringizni yozing — u shu yerda holati bilan turadi.')}
                  icon="chatbubble-ellipses-outline"
                />
              </Card>
            ) : (
              rows.map(row => (
                <View key={row.id} style={[clayCard, { padding: space.lg, gap: space.sm }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
                    <Pill label={t(KIND_LABEL[row.kind])} tone="violet" />
                    <Pill label={t(STATUS_LABEL[row.status] ?? STATUS_LABEL.yangi)} tone={row.status === 'javob' ? 'ok' : 'neutral'} />
                    <Text style={[font.tiny, { marginLeft: 'auto' }]}>{formatDateTime(row.createdAt)}</Text>
                  </View>
                  <Text style={[font.body, { lineHeight: 21 }]}>{row.message}</Text>
                  {row.reply ? (
                    <View
                      style={{
                        borderLeftWidth: 3,
                        borderLeftColor: colors.violet600,
                        paddingLeft: space.md,
                        gap: 3,
                      }}
                    >
                      <Text style={[font.tiny, { color: colors.muted, fontWeight: '800' }]}>
                        {t('Javob')}
                        {row.repliedAt ? ` · ${formatDateTime(row.repliedAt)}` : ''}
                      </Text>
                      <Text style={[font.small, { color: colors.ink }]}>{row.reply}</Text>
                    </View>
                  ) : null}
                </View>
              ))
            )}
          </View>

          <Text style={[font.tiny, { color: colors.muted, textAlign: 'center' }]}>
            {t('Murojaatingiz faqat platforma jamoasi uchun — bu shikoyat bo‘limi emas, javob kerak bo‘lsa sizning bildirishnomalaringizga keladi.')}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
