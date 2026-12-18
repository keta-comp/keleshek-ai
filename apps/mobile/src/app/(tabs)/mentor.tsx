import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useT } from '@/i18n';
import type { ScrollViewInstance } from 'react-native';
import { buildRoadmapInput } from '@/lib/roadmapInsight';
import type { AiResponse } from '@/lib/ai';
import {
  createMentorConversation,
  fetchMentorConversation,
  fetchRoadmapModel,
  persistChatMessage,
  touchConversation,
} from '~/lib/api';
import { requestAi } from '~/lib/ai';
import { readOnboarded } from '~/lib/onboarding';
import { useSession } from '~/lib/session';
import { colors, font, radius, space, clay } from '~/lib/theme';
import MASCOT from '~assets/brand/mascot-speaking.png';

interface Bubble {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  at: number;
  error?: string | null;
}

let seq = 0;
const uid = () => `m${Date.now().toString(36)}${(seq++).toString(36)}`;

function clock(at: number) {
  const d = new Date(at);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const PROMPTS = [
  'Bugun nimani tugatsam bo‘ladi?',
  'Rejamdagi keyingi qadam nima?',
  'Bu kasbga qanday yo‘l bilan yetib boraman?',
];

/** Darsga ulangan suhbatda tez savol bitta — dars matniga qaratilgan. */
const LESSON_PROMPTS = ['Bu darsni oddiy tilda, qadamma-qadam tushuntiring.'];

export default function MentorScreen() {
  const t = useT();
  const user = useSession(state => state.user);
  const params = useLocalSearchParams<{ lesson?: string; lessonTitle?: string }>();
  /**
   * Dars ekranidan kelgan `?lesson=` parametri suhbatni shu darsga ulangani
   * bildiradi: keyin har bir xabar `lesson_help` bo'lib ketadi (dars matnini
   * server bazadan o'qiydi). «Ayirish» bosilganda parametr ham tozalanadi —
   * aks holda sahifaga qaytishda qayta ulangib qoladi.
   */
  const [lesson, setLesson] = useState<{ id: string; title: string } | null>(null);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const scroller = useRef<ScrollViewInstance | null>(null);
  const hydrated = useRef(false);

  useFocusEffect(
    useCallback(() => {
      if (hydrated.current || !user) return;
      hydrated.current = true;
      void (async () => {
        const chat = await fetchMentorConversation(user.id);
        if (!chat) return;
        setConversationId(chat.id);
        setBubbles(
          chat.messages.map(m => ({
            id: uid(),
            role: m.role,
            content: m.content,
            at: new Date(m.created_at).getTime(),
          })),
        );
      })();
    }, [user]),
  );

  useEffect(() => {
    if (!params.lesson) return;
    setLesson({ id: params.lesson, title: (params.lessonTitle ?? '').trim() });
  }, [params.lesson, params.lessonTitle]);

  const detachLesson = () => {
    setLesson(null);
    void router.setParams({ lesson: undefined, lessonTitle: undefined });
  };

  useEffect(() => {
    if (!bubbles.length) return;
    const timer = setTimeout(() => scroller.current?.scrollToEnd({ animated: true }), 60);
    return () => clearTimeout(timer);
  }, [bubbles.length, sending]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || sending || !user) return;
    setDraft('');
    setNotice(null);
    setSending(true);
    setBubbles(prev => [...prev, { id: uid(), role: 'user', content, at: Date.now() }]);

    const roadmap = await fetchRoadmapModel(user.id);
    const history = bubbles
      .filter(b => !b.error)
      .map(b => ({ role: b.role, content: b.content }));

    const result: AiResponse = await requestAi({
      action: lesson ? 'lesson_help' : 'mentor_chat',
      ...(lesson ? { lessonId: lesson.id } : {}),
      messages: [...history, { role: 'user', content }],
      roadmap: buildRoadmapInput(roadmap, null) ?? undefined,
    });

    setBubbles(prev => [
      ...prev,
      {
        id: uid(),
        role: 'assistant',
        content: result.ok ? (result.text ?? '') : '',
        at: Date.now(),
        error: result.ok ? null : result.message ?? t('AI javob bera olmadi.'),
      },
    ]);
    setSending(false);
    if (!result.ok) setNotice(result.message ?? t('AI javob bera olmadi.'));
    else if (result.code === 'not_configured') {
      setNotice(result.message ?? t('AI yordamchi hozircha ishga tayyor emas.'));
    }

    // Suhbat bazaga yoziladi — web versiyadagi bilan bir xil jadval, shuning
    // uchun brauzerdan davom ettirish mumkin.
    try {
      let cid = conversationId;
      if (!cid) {
        cid = await createMentorConversation(user.id, content, roadmap?.goalCareer ?? null);
        setConversationId(cid);
      }
      if (cid) {
        await persistChatMessage(cid, 'user', content);
        if (result.ok && result.text) await persistChatMessage(cid, 'assistant', result.text);
        await touchConversation(cid);
      }
    } catch {
      /* yozuv muvaffaqiyatsiz — xabar suhbatda ko'rinadi, serverda yo'q */
    }
  }

  if (!readOnboarded()) return <Redirect href="/onboarding" />;
  if (!user) return <Redirect href="/kirish" />;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.md,
          paddingHorizontal: space.xl,
          paddingTop: space.xl,
          paddingBottom: space.md,
          backgroundColor: colors.surface,
          boxShadow: clay.raised,
          borderBottomWidth: 1,
          borderBottomColor: colors.line,
        }}
      >
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="chevron-back" size={22} color={colors.inkSoft} />
        </Pressable>
        <Image source={MASCOT} style={{ width: 38, height: 38, borderRadius: 19 }} contentFit="cover" />
        <View style={{ flex: 1 }}>
          <Text style={[font.h3, { fontSize: 15 }]}>{t('KELESHEK AI mentor')}</Text>
          <Text style={font.tiny}>
            {sending ? t('Yozmoqda…') : t('Rejangiz va darslaringiz bilan ishlaydi')}
          </Text>
        </View>
      </View>

      <ScrollView
        ref={scroller}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: space.xl, gap: space.md, paddingBottom: space.lg }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {!bubbles.length ? (
          <View style={{ gap: space.md, paddingTop: space.xl }}>
            <Text style={[font.body, { textAlign: 'center', color: colors.muted }]}>
              {lesson
                ? t('Dars bo‘yicha savolingizni yozing…')
                : t('Savolingizni yozing — yoki quyidagilardan birini tanlang:')}
            </Text>
            {(lesson ? LESSON_PROMPTS : PROMPTS).map(p => (
              <Pressable key={p} onPress={() => void send(t(p))}>
                <View
                  style={{
                    backgroundColor: colors.violet50,
                    boxShadow: clay.chip,
                    borderRadius: radius.lg,
                    paddingHorizontal: space.lg,
                    paddingVertical: 12,
                  }}
                >
                  <Text style={[font.small, { color: colors.violet700, fontWeight: '700', fontSize: 13.5 }]}>
                    {t(p)}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        ) : null}

        {bubbles.map(b => {
          const mine = b.role === 'user';
          return (
            <View key={b.id} style={{ flexDirection: 'row', justifyContent: mine ? 'flex-end' : 'flex-start' }}>
              <View
                style={{
                  maxWidth: '84%',
                  backgroundColor: mine ? colors.violet600 : colors.surface,
                  borderRadius: radius.lg,
                  paddingHorizontal: space.lg,
                  paddingVertical: 11,
                  borderWidth: mine ? 0 : 1,
                  borderColor: colors.line,
                  boxShadow: clay.raised,
                  gap: 4,
                }}
              >
                {mine ? (
                  <Text style={[font.body, { color: '#fff', fontSize: 14.5 }]}>{b.content}</Text>
                ) : b.error ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                    <Ionicons name="alert-circle-outline" size={15} color={colors.danger} />
                    <Text style={[font.small, { color: colors.danger, fontSize: 13.5 }]}>{b.error}</Text>
                  </View>
                ) : (
                  <Text style={[font.body, { color: colors.ink, fontSize: 14.5 }]}>{b.content}</Text>
                )}
                <Text
                  style={[
                    font.tiny,
                    { fontSize: 10.5, textAlign: 'right', color: mine ? 'rgba(255,255,255,0.8)' : colors.faint },
                  ]}
                >
                  {clock(b.at)}
                </Text>
              </View>
            </View>
          );
        })}

        {sending ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <ActivityIndicator size="small" color={colors.violet600} />
            <Text style={font.tiny}>{t('O‘ylamoqda…')}</Text>
          </View>
        ) : null}
      </ScrollView>

      {notice ? (
        <Text
          style={[
            font.tiny,
            { paddingHorizontal: space.xl, paddingBottom: space.sm, color: colors.warn },
          ]}
        >
          {notice}
        </Text>
      ) : null}

      {lesson ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.sm,
            marginHorizontal: space.md,
            marginBottom: space.xs,
            padding: space.sm,
            borderRadius: radius.md,
            backgroundColor: colors.violet50,
          }}
        >
          <Ionicons name="book-outline" size={15} color={colors.violet700} style={{ marginTop: 1 }} />
          <Text style={[font.tiny, { flex: 1, color: colors.violet700, fontWeight: '700' }]} numberOfLines={2}>
            {t('Savol shu darsga ulangan: «{title}»', { title: lesson.title || t('Dars') })}
          </Text>
          <Pressable onPress={detachLesson} hitSlop={10}>
            <Text style={[font.tiny, { color: colors.violet700, textDecorationLine: 'underline' }]}>
              {t('Darsni ayirish')}
            </Text>
          </Pressable>
        </View>
      ) : null}

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
          padding: space.md,
          paddingBottom: Platform.OS === 'android' ? space.lg : space.md,
          backgroundColor: colors.surface,
          boxShadow: clay.raised,
          borderTopWidth: 1,
          borderTopColor: colors.line,
        }}
      >
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder={lesson ? t('Dars bo‘yicha savolingizni yozing…') : t('Xabar yozing…')}
          placeholderTextColor={colors.faint}
          multiline
          maxLength={1200}
          style={{
            flex: 1,
            maxHeight: 110,
            minHeight: 44,
            paddingHorizontal: space.lg,
            paddingVertical: 11,
            borderRadius: radius.lg,
            backgroundColor: colors.canvas,
            fontSize: 15,
            color: colors.ink,
          }}
        />
        <Pressable
          onPress={() => void send(draft)}
          disabled={!draft.trim() || sending}
          style={{
            width: 44,
            height: 44,
            borderRadius: radius.md,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: draft.trim() && !sending ? colors.violet600 : colors.violet200,
          }}
        >
          <Ionicons name="send" size={19} color="#fff" />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
