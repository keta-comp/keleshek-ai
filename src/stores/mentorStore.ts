/**
 * AI Mentor suhbatini saqlaydi.
 *
 * Ikkita qatlam: har doim brauzerdagi localStorage (backend bo'lmasa ham
 * tarix yo'qolmasin) va imkon bo'lsa Supabase'dagi conversations /
 * chat_messages jadvallari. Server javob bermaganda interfeys "faqat shu
 * brauzerda" deb ochiq yozadi — saqlangandek ko'rsatilmaydi.
 */
import { create } from 'zustand';
import { tr } from '../i18n';
import { requestAi } from '../lib/ai';
import { refreshAiContext } from '../lib/aiPayload';
import { buildRoadmapInput } from '../lib/roadmapInsight';
import type { AiContext } from '../lib/aiPayload';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useAuthStore } from './authStore';
import { useRoadmapStore, mergeSchedule } from './roadmapStore';
import { bindUserStorage, claimLegacy, userKey } from '../lib/userStorage';

export interface MentorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  /** Xabar hali faqat brauzerda — serverga yozib bo'lmagan. */
  localOnly: boolean;
  error?: string | null;
}

export interface ConversationSummary {
  id: string;
  title: string;
  lastMessageAt: string | null;
}

export type MentorStatus =
  | 'idle' | 'ok' | 'rate_limited' | 'unauthorized' | 'not_configured' | 'offline' | 'error';

interface PersistedChat {
  conversationId: string;
  title: string;
  messages: MentorMessage[];
  userId: string | null;
}

const STORAGE_KEY = 'keleshek:mentor-chat:v1';

function uid(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `m${Date.now()}${Math.floor(Math.random() * 1e6)}`;
}

const STATUS_CODES: MentorStatus[] = ['rate_limited', 'unauthorized', 'not_configured', 'offline', 'error'];

/** Javobdaki erkin kodni interfeys tushunadigan holatga aylantiradi. */
function toStatus(ok: boolean, code: string | null): MentorStatus {
  if (!ok) return STATUS_CODES.includes(code as MentorStatus) ? (code as MentorStatus) : 'error';
  return code === 'not_configured' ? 'not_configured' : 'ok';
}

function readLocal(): PersistedChat | null {
  try {
    const raw = localStorage.getItem(userKey(STORAGE_KEY));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedChat;
    if (!parsed || !Array.isArray(parsed.messages) || parsed.messages.length === 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeLocal(state: MentorState) {
  if (!state.conversationId) return;
  try {
    const payload: PersistedChat = {
      conversationId: state.conversationId,
      title: state.title,
      messages: state.messages.slice(-60),
      userId: useAuthStore.getState().user?.id ?? null,
    };
    localStorage.setItem(userKey(STORAGE_KEY), JSON.stringify(payload));
  } catch {
    /* yopiq localStorage — suhbat faqat xotirada qoladi */
  }
}

async function serverConversation(userId: string): Promise<{ id: string; title: string } | null> {
  const { data } = await supabase
    .from('conversations')
    .select('id, title, last_message_at')
    .eq('user_id', userId)
    .eq('purpose', 'mentor')
    .eq('status', 'active')
    .order('last_message_at', { ascending: false, nullsFirst: false })
    .order('started_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return data ? { id: data.id as string, title: (data.title as string) ?? tr('Yangi suhbat') } : null;
}

async function serverMessages(conversationId: string): Promise<MentorMessage[]> {
  const { data } = await supabase
    .from('chat_messages')
    .select('role, content, created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })
    .limit(60);
  return (data ?? [])
    .filter(row => row.role === 'user' || row.role === 'assistant')
    .map(row => ({
      id: uid(),
      role: row.role as 'user' | 'assistant',
      content: row.content as string,
      createdAt: row.created_at as string,
      localOnly: false,
    }));
}

async function persistMessage(conversationId: string, message: MentorMessage) {
  const { error } = await supabase.from('chat_messages').insert({
    conversation_id: conversationId,
    role: message.role,
    content: message.content,
    created_at: message.createdAt,
  });
  return error ? message.id : null;
}

export interface MentorState {
  conversationId: string | null;
  title: string;
  messages: MentorMessage[];
  conversations: ConversationSummary[];
  sending: boolean;
  hydrated: boolean;
  storage: 'local' | 'server';
  status: MentorStatus;
  notice: string | null;
  remaining: number | null;
  /**
   * O'quvchi hozir ochiq turgan dars. Bo'lsa har bir xabar `lesson_help`
   * bo'ladi va javob shu darsning bazadagi matniga taylanadi.
   */
  lesson: { id: string; title: string } | null;
  hydrate: (force?: boolean) => Promise<void>;
  send: (text: string) => Promise<void>;
  setLesson: (lesson: { id: string; title: string } | null) => void;
  startNew: () => Promise<void>;
  openConversation: (id: string) => Promise<void>;
  dismissNotice: () => void;
  clear: () => void;
}

const GREETING =
  'Salom! Men Keleshek AI mentormani. Kasb tanlash, imtihon, universitet yoki kurs haqida savol bering — javoblaringizni test natijangiz bilan birga olaman.';

export const useMentorStore = create<MentorState>((set, get) => ({
  conversationId: null,
  title: tr('Yangi suhbat'),
  messages: [],
  conversations: [],
  sending: false,
  hydrated: false,
  storage: 'local',
  status: 'idle',
  notice: null,
  remaining: null,
  lesson: null,

  setLesson: lesson => {
    const current = get().lesson;
    if (current?.id === lesson?.id) return;
    set({ lesson });
  },

  hydrate: async force => {
    if (get().hydrated && !force) return;
    const local = readLocal();
    if (local) {
      set({
        conversationId: local.conversationId,
        title: local.title,
        messages: local.messages,
        hydrated: true,
        storage: 'local',
      });
    } else {
      set({ hydrated: true });
    }

    const userId = useAuthStore.getState().user?.id;
    if (!userId || !isSupabaseConfigured) return;
    try {
      const remote = await serverConversation(userId);
      if (remote) {
        const history = await serverMessages(remote.id);
        if (history.length > 0 && (!local || history.length >= local.messages.length)) {
          set({ conversationId: remote.id, title: remote.title, messages: history, storage: 'server' });
        }
      }
      const { data: list } = await supabase
        .from('conversations')
        .select('id, title, last_message_at')
        .eq('user_id', userId)
        .eq('purpose', 'mentor')
        .order('last_message_at', { ascending: false, nullsFirst: false })
        .limit(10);
      set({
        conversations: (list ?? []).map(row => ({
          id: row.id as string,
          title: (row.title as string) ?? tr('Suhbat'),
          lastMessageAt: (row.last_message_at as string | null) ?? null,
        })),
      });
    } catch {
      /* server tarixi kelmasa — lokal suhbat ishlatiladi, yashirilmaydi */
    }
  },

  send: async text => {
    const content = text.trim();
    if (!content || get().sending) return;

    const ctx = await refreshAiContext(useAuthStore.getState().user?.id);
    const { roadmap, stats: roadmapStats } = useRoadmapStore.getState();
    const history = get().messages.filter(m => !m.error).map(m => ({ role: m.role, content: m.content }));
    const lesson = get().lesson;

    const userMessage: MentorMessage = {
      id: uid(), role: 'user', content, createdAt: new Date().toISOString(), localOnly: true,
    };
    set({
      messages: [...get().messages, userMessage],
      sending: true,
      status: 'idle',
      notice: null,
    });
    writeLocal(get());

    const result = await requestAi({
      // Dars ochiq bo'lsa javob shu darsning matniga bog'lanadi — aks holda
      // umumiy mentor suhbati.
      action: lesson ? 'lesson_help' : 'mentor_chat',
      lessonId: lesson?.id,
      // Test komil bo'lmasa store baribir ballar chiqaradi — ularni yuborish
      // modelni "test natijangiz" deb da'vo qilishga majbur qiladi.
      topCareers: ctx.hasResult ? ctx.topCareers : [],
      answers: ctx.answers,
      report: ctx.hasResult ? ctx.report : {},
      messages: [...history, { role: 'user', content }],
      // Reja bo'lsa mentor «umumiy chatbot» emas, o'quvchining bugungi
      // vazifalaridan xabardor bo'ladi. Material nomlari bu yo'lda
      // o'qilmaydi (har xabarga qo'shimcha so'rov) — model kurs nomini
      // faqat rejadagi vazifa sarlavhasidan oladi.
      roadmap: buildRoadmapInput(roadmap, roadmapStats, {
        schedule: mergeSchedule(roadmap, useRoadmapStore.getState().preferences),
      }) ?? undefined,
    });

    const reply: MentorMessage = {
      id: uid(),
      role: 'assistant',
      content: result.text ?? '',
      createdAt: new Date().toISOString(),
      localOnly: true,
      error: result.ok ? null : result.message ?? tr('AI javob bera olmadi.'),
    };

    set(state => ({
      messages: [...state.messages, reply],
      sending: false,
      status: toStatus(result.ok, result.code),
      notice: result.ok
        ? result.code === 'not_configured'
          ? result.message ?? (ctx.hasResult
            ? tr('Bu javob test natijangizdan hisoblandi.')
            : tr('Kasb testi yakunlanmagan — quyidagilar natija emas, taxmin.'))
          : null
        : reply.error,
      remaining: result.remaining ?? state.remaining,
    }));
    writeLocal(get());

    const userId = useAuthStore.getState().user?.id;
    if (!userId || !isSupabaseConfigured) return;

    try {
      let conversationId = get().conversationId;
      if (!conversationId) {
        const { data: created } = await supabase
          .from('conversations')
          .insert({
            user_id: userId,
            title: content.slice(0, 60),
            purpose: 'mentor',
            context: { topCareer: ctx.topCareers[0]?.title ?? null },
          })
          .select('id')
          .single();
        conversationId = (created?.id as string) ?? null;
        if (conversationId) {
          set({ conversationId, title: content.slice(0, 60) });
        }
      }
      if (!conversationId) return;

      const pending = get().messages.filter(m => m.localOnly && m.content);
      const failed: string[] = [];
      for (const msg of pending) {
        const bad = await persistMessage(conversationId, msg);
        if (bad) failed.push(bad);
      }
      set(state => ({
        storage: 'server',
        messages: state.messages.map(m => (failed.includes(m.id) ? m : { ...m, localOnly: false })),
      }));
      writeLocal(get());
    } catch {
      set({ notice: tr('Suhbat tarixi saqlanmadi — xabarlar faqat shu qurilmada qoladi.') });
    }
  },

  startNew: async () => {
    const userId = useAuthStore.getState().user?.id;
    try { localStorage.removeItem(userKey(STORAGE_KEY)); } catch { /* yopiq rejim */ }
    set({
      conversationId: null,
      title: tr('Yangi suhbat'),
      messages: [],
      notice: null,
      status: 'idle',
      storage: userId && isSupabaseConfigured ? 'server' : 'local',
    });
    if (userId) await get().hydrate(true);
  },

  openConversation: async id => {
    const summary = get().conversations.find(c => c.id === id);
    if (!summary) return;
    const messages = await serverMessages(id);
    set({ conversationId: id, title: summary.title, messages, storage: 'server', notice: null });
    writeLocal(get());
  },

  dismissNotice: () => set({ notice: null }),

  clear: () => {
    try { localStorage.removeItem(userKey(STORAGE_KEY)); } catch { /* yopiq rejim */ }
    set({ conversationId: null, title: tr('Yangi suhbat'), messages: [], conversations: [], notice: null, status: 'idle' });
  },
}));

/**
 * Hisob almashganda suhbat shu foydalanuvchining brauzer bo'limiga
 * o'tkaziladi. Server tomonida eski yozuv o'chirilmaydi — faqat in-memory
 * holat tozalanadi, keyin useMentor.init() o'z tarixini yuklaydi.
 */
bindUserStorage(() => {
  claimLegacy(STORAGE_KEY);
  useMentorStore.setState({
    conversationId: null,
    title: tr('Yangi suhbat'),
    messages: [],
    conversations: [],
    storage: 'local',
    hydrated: false,
    status: 'idle',
    notice: null,
    lesson: null,
  });
});

export const mentorGreeting = GREETING;

export function suggestionChips(ctx: AiContext, roadmapTask?: string | null): string[] {
  // Reja bo'lsa birinchi savol shu kungi vazifadan — mentor «umumiy chatbot»
  // emasligi birinchi qarashda ko'rinadi.
  const road = roadmapTask
    ? [tr("{title} vazifasini bugun qanday samarali bajaray?", { title: roadmapTask })]
    : [];
  const top = ctx.topCareers[0];
  if (!top) {
    return [
      ...road,
      tr('Kasb testi qancha vaqt oladi?'),
      tr('Testga tayyorgarlik ko‘rish uchun nima qilay?'),
      tr('Qaysi fanlar mening kelajagimga ko‘proq kerak bo‘ladi?'),
    ].slice(0, 4);
  }
  return [
    ...road,
    tr('{title} bo‘lish uchun maktabda qaysi fanlarni kuchaytiray?', { title: top.title }),
    tr("{title} yo'nalishida O'zbekistonda qaysi universitetlar yaxshi?", { title: top.title }),
    tr('Testda {score}% chiqdi — keyingi 3 oyda aniq nima qilay?', { score: top.score }),
    ctx.topCareers[1]
      ? tr("{title} bilan {other} o'rtasida qanday tanlashim kerak?", { title: top.title, other: ctx.topCareers[1].title })
      : tr('{title} bozorda talab qilinadimi?', { title: top.title }),
  ].slice(0, 4);
}

