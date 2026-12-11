import { create } from 'zustand';
import { tr } from '../i18n';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { reportRow, requestAi } from '../lib/ai';
import { getAiContext } from '../lib/aiPayload';
import { useAuthStore } from './authStore';
import type { OnboardingProfile, ChatMessage, AICareerReport } from '../types';

interface OnboardingState {
  profile: OnboardingProfile | null;
  report: AICareerReport | null;
  loading: boolean;
  saving: boolean;

  // Step navigation
  currentStep: number;
  setStep: (step: number) => void;

  // Basic Info (Step 1)
  basicInfo: {
    fullName: string;
    dateOfBirth: string;
    gender: string;
    region: string;
    school: string;
    grade: number | null;
  };
  setBasicInfo: (info: Partial<OnboardingState['basicInfo']>) => void;

  // Academic Info (Step 2)
  academicInfo: {
    favoriteSubjects: string[];
    currentGrades: Record<string, string>;
    olympiads: Array<{
      name: string;
      year: number;
      level: string;
      result: string;
    }>;
    languages: Array<{
      name: string;
      level: string;
    }>;
    certificates: Array<{
      name: string;
      score: string;
      year: number;
    }>;
  };
  setAcademicInfo: (info: Partial<OnboardingState['academicInfo']>) => void;

  // Personality Quiz (Step 3)
  personalityAnswers: Record<string, string | string[]>;
  setPersonalityAnswer: (questionId: string, answer: string | string[]) => void;

  // AI Interview (Step 4)
  chatMessages: ChatMessage[];
  addChatMessage: (message: ChatMessage) => void;
  isTyping: boolean;
  setIsTyping: (typing: boolean) => void;

  // Actions
  fetchProfile: () => Promise<void>;
  saveStep1: () => Promise<{ error: string | null }>;
  saveStep2: () => Promise<{ error: string | null }>;
  saveStep3: () => Promise<{ error: string | null }>;
  completeOnboarding: () => Promise<{ error: string | null }>;
  generateReport: () => Promise<{ error: string | null }>;
  reset: () => void;
}

const initialBasicInfo = {
  fullName: '',
  dateOfBirth: '',
  gender: '',
  region: '',
  school: '',
  grade: null,
};

const initialAcademicInfo = {
  favoriteSubjects: [],
  currentGrades: {},
  olympiads: [],
  languages: [],
  certificates: [],
};

export const useOnboardingStore = create<OnboardingState>((set, get) => ({
  profile: null,
  report: null,
  loading: false,
  saving: false,
  currentStep: 1,
  basicInfo: initialBasicInfo,
  academicInfo: initialAcademicInfo,
  personalityAnswers: {},
  chatMessages: [],
  isTyping: false,

  setStep: (step) => set({ currentStep: step }),

  setBasicInfo: (info) => set((state) => ({
    basicInfo: { ...state.basicInfo, ...info }
  })),

  setAcademicInfo: (info) => set((state) => ({
    academicInfo: { ...state.academicInfo, ...info }
  })),

  setPersonalityAnswer: (questionId, answer) => set((state) => ({
    personalityAnswers: { ...state.personalityAnswers, [questionId]: answer }
  })),

  addChatMessage: (message) => set((state) => ({
    chatMessages: [...state.chatMessages, message]
  })),

  setIsTyping: (typing) => set({ isTyping: typing }),

  fetchProfile: async () => {
    set({ loading: true });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        set({ loading: false });
        return;
      }

      const { data: profile } = await supabase
        .from('onboarding_profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (profile) {
        set({
          profile,
          currentStep: profile.current_step || 1,
          basicInfo: {
            fullName: profile.full_name || '',
            dateOfBirth: profile.date_of_birth || '',
            gender: profile.gender || '',
            region: profile.region || '',
            school: profile.school || '',
            grade: profile.grade,
          },
          academicInfo: {
            favoriteSubjects: profile.favorite_subjects || [],
            currentGrades: profile.current_grades || {},
            olympiads: profile.olympiads || [],
            languages: profile.languages || [],
            certificates: profile.certificates || [],
          },
          personalityAnswers: profile.personality_answers || {},
          chatMessages: profile.interview_messages || [],
        });
      }

      // Also fetch the AI report if exists
      const { data: report } = await supabase
        .from('ai_career_reports')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (report) {
        set({ report });
      }
    } finally {
      set({ loading: false });
    }
  },

  saveStep1: async () => {
    set({ saving: true });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        set({ saving: false });
        return { error: tr('Foydalanuvchi topilmadi') };
      }

      const { basicInfo } = get();

      const { error } = await supabase
        .from('onboarding_profiles')
        .upsert({
          user_id: user.id,
          full_name: basicInfo.fullName,
          date_of_birth: basicInfo.dateOfBirth || null,
          gender: basicInfo.gender || null,
          region: basicInfo.region || null,
          school: basicInfo.school || null,
          grade: basicInfo.grade,
          current_step: 2,
        }, { onConflict: 'user_id' });

      if (error) {
        set({ saving: false });
        return { error: error.message };
      }

      // Also update main profile
      await supabase
        .from('profiles')
        .update({
          full_name: basicInfo.fullName,
          onboarding_step: 2,
        })
        .eq('id', user.id);

      set({ currentStep: 2, saving: false });
      return { error: null };
    } catch {
      set({ saving: false });
      return { error: tr('Saqlashda xatolik yuz berdi') };
    }
  },

  saveStep2: async () => {
    set({ saving: true });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        set({ saving: false });
        return { error: tr('Foydalanuvchi topilmadi') };
      }

      const { academicInfo } = get();

      const { error } = await supabase
        .from('onboarding_profiles')
        .update({
          favorite_subjects: academicInfo.favoriteSubjects,
          current_grades: academicInfo.currentGrades,
          olympiads: academicInfo.olympiads,
          languages: academicInfo.languages,
          certificates: academicInfo.certificates,
          current_step: 3,
        })
        .eq('user_id', user.id);

      if (error) {
        set({ saving: false });
        return { error: error.message };
      }

      await supabase
        .from('profiles')
        .update({ onboarding_step: 3 })
        .eq('id', user.id);

      set({ currentStep: 3, saving: false });
      return { error: null };
    } catch {
      set({ saving: false });
      return { error: tr('Saqlashda xatolik yuz berdi') };
    }
  },

  saveStep3: async () => {
    set({ saving: true });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        set({ saving: false });
        return { error: tr('Foydalanuvchi topilmadi') };
      }

      const { personalityAnswers } = get();

      const { error } = await supabase
        .from('onboarding_profiles')
        .update({
          personality_answers: personalityAnswers,
          personality_quiz_completed: true,
          current_step: 4,
        })
        .eq('user_id', user.id);

      if (error) {
        set({ saving: false });
        return { error: error.message };
      }

      await supabase
        .from('profiles')
        .update({ onboarding_step: 4 })
        .eq('id', user.id);

      set({ currentStep: 4, saving: false });
      return { error: null };
    } catch {
      set({ saving: false });
      return { error: tr('Saqlashda xatolik yuz berdi') };
    }
  },

  completeOnboarding: async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return { error: tr('Foydalanuvchi topilmadi') };

      const { error } = await supabase
        .from('profiles')
        .update({ onboarding_completed: true, onboarding_step: 4 })
        .eq('id', user.id);

      if (error) return { error: error.message };
      // DashboardRouter authStore.profile bo'yicha yo'naltiradi: shu yerda
      // yangilanmasa, onboardingni tugatgan o'quvchi yana /onboardingga qaytadi.
      useAuthStore.setState(state =>
        state.profile
          ? { profile: { ...state.profile, onboarding_completed: true, onboarding_step: 4 } }
          : {},
      );
      return { error: null };
    } catch {
      return { error: tr('Xatolik yuz berdi') };
    }
  },

  generateReport: async () => {
    set({ saving: true });
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        set({ saving: false });
        return { error: tr('Hisobot uchun tizimga kiring.') };
      }

      const { chatMessages, basicInfo, academicInfo } = get();
      const ctx = getAiContext();
      if (!ctx.hasResult) {
        set({ saving: false });
        return {
          error: tr('Hisobot uchun avval kasb testini yakunlang — AI ixtiro qilgan maʼlumot yozilmaydi.'),
        };
      }

      const res = await requestAi({
        action: 'generate_report',
        topCareers: ctx.topCareers,
        answers: ctx.answers,
        report: ctx.report,
        messages: chatMessages.map(m => ({
          role: m.role === 'assistant' ? ('assistant' as const) : ('user' as const),
          content: m.content,
        })),
        basic_info: {
          fullName: basicInfo.fullName,
          grade: basicInfo.grade === null ? undefined : String(basicInfo.grade),
          region: basicInfo.region,
          school: basicInfo.school,
        },
        academic_info: {
          favoriteSubjects: academicInfo.favoriteSubjects,
          languages: academicInfo.languages,
        },
      });

      if (!res.report) {
        set({ saving: false });
        return { error: res.message ?? tr('AI hisobot qaytarmadi — qayta urinib ko‘ring.') };
      }

      const reportData = res.report as unknown as AICareerReport;

      // Sahifada ko'rsatish uchun avval qo'yamiz — server yozmasa ham yo'qolmaydi.
      set({ report: { ...reportData, interview_transcript: chatMessages }, saving: false });

      if (!isSupabaseConfigured) {
        return { error: tr('Backend ulanmagan — hisobot faqat shu brauzerda ko‘rsatildi.') };
      }

      const { error: saveError } = await supabase
        .from('ai_career_reports')
        .upsert(
          {
            ...reportRow(reportData as unknown as Record<string, unknown>, res.source),
            user_id: user.id,
            interview_transcript: chatMessages,
            generated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' },
        );

      await supabase
        .from('onboarding_profiles')
        .update({ interview_completed: true, interview_messages: chatMessages })
        .eq('user_id', user.id);

      return {
        error: saveError
          ? tr('Hisobot tayyor, lekin serverga yozib bo‘lmadi: {detail}', { detail: saveError.message })
          : null,
      };
    } catch (e) {
      set({ saving: false });
      return {
        error: e instanceof Error ? e.message : tr('Hisobot yaratib bo‘lmadi — aloqani tekshiring.'),
      };
    }
  },

  reset: () => set({
    profile: null,
    report: null,
    currentStep: 1,
    basicInfo: initialBasicInfo,
    academicInfo: initialAcademicInfo,
    personalityAnswers: {},
    chatMessages: [],
    isTyping: false,
  }),
}));
