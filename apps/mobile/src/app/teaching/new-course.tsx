import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useT } from '@/i18n';
import { Header, PrimaryButton } from '~/components/ui';
import { createCourse } from '~/lib/teaching';
import { useSession } from '~/lib/session';
import { clay, clayCard, colors, font, radius, space } from '~/lib/theme';

/** Kategoriyalar — `courses.category`ga yoziladigan qiymatlar (vebdagi ro'yxat bilan bir xil). */
const CATEGORIES = [
  'Dasturlash',
  'Matematika',
  'Fizika',
  'Biologiya',
  'Kimyo',
  'Ingliz tili',
  'Tarix',
  'Iqtisodiyot',
  'Tibbiyot',
  'Dizayn',
  'Biznes',
  'Boshqa',
];

const MIN_TITLE = 3;
const MAX_TITLE = 120;
const MAX_DESC = 1200;

export default function NewCourseScreen() {
  const t = useT();
  const uid = useSession(state => state.user?.id ?? null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'good' | 'bad'; text: string } | null>(null);

  const trimmed = title.trim();
  const canSubmit = trimmed.length >= MIN_TITLE && !busy;

  const submit = async () => {
    if (!canSubmit) return;
    setBusy(true);
    setNotice(null);
    const res = await createCourse(uid, { title: trimmed, description, category });
    setBusy(false);
    if (res.error || !res.id) {
      setNotice({ tone: 'bad', text: res.error ?? t('Kurs yozilmadi.') });
      return;
    }
    // Kurs yaratilgach darhol tahrirlash sahifasiga — dars qo'shmasdan
    // «e'lon qilingan» holatga bo'sh kurs tushmasin.
    router.replace({ pathname: '/teaching/course/[id]', params: { id: res.id } });
  };

  const field = {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: clay.edge,
    backgroundColor: colors.surface,
    padding: space.md,
    fontSize: 15,
    color: colors.ink,
  } as const;

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Header title={t('Yangi kurs')} subtitle={t('Kurs qoralama holatda saqlanadi')} onBack={() => router.back()} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: space.xl, paddingBottom: 44, gap: space.lg }}
          showsVerticalScrollIndicator={false}
        >
          <View style={[clayCard, { padding: space.lg, gap: space.md }]}>
            <Text style={font.h3}>{t('Kurs nomi')}</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              maxLength={MAX_TITLE + 40}
              placeholder={t('Masalan: Algebra — 9-sinf boshlanish')}
              placeholderTextColor={colors.faint}
              style={field}
            />
            {title.length > MAX_TITLE ? (
              <Text style={[font.tiny, { color: colors.danger }]}>{t('{n} belgidan ortiqcha', { n: title.length - MAX_TITLE })}</Text>
            ) : null}

            <Text style={[font.h3, { marginTop: space.sm }]}>{t('Qisqa tavsif')}</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              multiline
              maxLength={MAX_DESC + 200}
              placeholder={t('Kurs nima oʻrgatadi, kimga moʻljallangan, oxirida nima qila oladi.')}
              placeholderTextColor={colors.faint}
              textAlignVertical="top"
              style={[field, { minHeight: 104 }]}
            />
            <Text style={font.tiny}>
              {description.length} / {MAX_DESC}
            </Text>

            <Text style={[font.h3, { marginTop: space.sm }]}>{t('Yoʻnalish')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {CATEGORIES.map(c => {
                const active = c === category;
                return (
                  <Pressable key={c} onPress={() => setCategory(c)} hitSlop={4}>
                    {({ pressed }) => (
                      <View
                        style={{
                          borderRadius: radius.pill,
                          paddingHorizontal: space.md + 1,
                          paddingVertical: 7,
                          borderWidth: 1,
                          borderColor: active ? colors.violet600 : clay.edge,
                          backgroundColor: active ? colors.violet600 : colors.surface,
                          transform: pressed ? [{ translateY: 1 }] : [],
                        }}
                      >
                        <Text style={{ fontSize: 13, fontWeight: '700', color: active ? '#fff' : colors.muted }}>{c}</Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={[clayCard, { padding: space.lg, gap: space.sm }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Ionicons name="lock-closed-outline" size={16} color={colors.violet600} />
              <Text style={[font.h3, { flex: 1 }]}>{t('Hozircha bepul')}</Text>
            </View>
            <Text style={[font.small, { color: colors.muted, lineHeight: 19 }]}>
              {t('Toʻlov tizimi ishga tushirilmagan — kurs bepul yaratiladi. Narx keyinroq administrator orqali belgilanadi.')}
            </Text>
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

          <PrimaryButton
            label={busy ? t('Yaratilmoqda…') : t('Kursni yaratish')}
            loading={busy}
            disabled={!canSubmit || trimmed.length < MIN_TITLE}
            onPress={() => void submit()}
          />
          {trimmed.length > 0 && trimmed.length < MIN_TITLE ? (
            <Text style={[font.tiny, { color: colors.warn, textAlign: 'center' }]}>
              {t('Kamida {n} ta belgi', { n: MIN_TITLE - trimmed.length })}
            </Text>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
