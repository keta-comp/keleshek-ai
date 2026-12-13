import { create } from 'zustand';
import type { User, Session } from '@supabase/supabase-js';
import { tr } from '../i18n';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { setCurrentUser } from '../lib/userStorage';
import { ROUTES } from '../config/routes';
import { normalizeGrade } from '../config/locality';
import type { Profile, UserRole } from '../types';

export interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
  role: 'student' | 'teacher' | 'parent';
  phone?: string;
  grade?: string;
  region?: string;
  school?: string;
}

export interface AuthResult {
  error: string | null;
  /** Email tasdiqlash kerak bo'lsa — hisob hali yaratilmagan. */
  needsConfirmation?: boolean;
}

interface AuthState {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  initialized: boolean;
  signUp: (input: SignUpInput) => Promise<AuthResult>;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<AuthResult>;
  completePasswordReset: (password: string) => Promise<AuthResult>;
  updateProfile: (patch: Partial<Profile>) => Promise<AuthResult>;
  /**
   * Qayta o‘qish: bazada yo‘q profil `null` bo‘ladi (brauzerdagi eski nusxaga
   * tayanmaymiz), javobsiz/offlayn so‘rov esa keshlangan profilni buzmaydi.
   */
  fetchProfile: () => Promise<void>;
  initialize: () => Promise<void>;
}

const OFFLINE_MESSAGE =
  'Server bilan bog‘lab bo‘lmadi. Internet aloqangizni tekshirib, qayta urinib ko‘ring.';

function toMessage(err: unknown): string {
  if (!err) return '';
  const e = err as { message?: string; name?: string };
  if (e.name === 'TypeError' || /failed to fetch|networkerror/i.test(e.message ?? '')) {
    return tr(OFFLINE_MESSAGE);
  }
  return e.message ?? tr('Noma’lum xato');
}

/**
 * Trigger profile yaratguncha qisqa kutish (bir marta 1s uxlash o'rniga).
 * `failed: true` — so'rov umuman javob olmadi (offlayn); `failed: false` va
 * `profile: null` — qator rostdan yo'q. Bularni ajratish kerak: xatoda keshlangan
 * profilni saqlab qolamiz, yo'q qatorni esa saqlab qolmaymiz.
 */
async function loadProfile(
  userId: string,
  attempts = 6,
): Promise<{ profile: Profile | null; failed: boolean }> {
  for (let i = 0; i < attempts; i++) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (error) return { profile: null, failed: true };
    if (data) return { profile: data as Profile, failed: false };
    if (i < attempts - 1) await new Promise(resolve => setTimeout(resolve, 250));
  }
  return { profile: null, failed: false };
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  profile: null,
  loading: false,
  initialized: false,

  signUp: async ({ email, password, fullName, role, phone, grade, region, school }) => {
    if (!isSupabaseConfigured) return { error: tr(OFFLINE_MESSAGE) };
    set({ loading: true });
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          // Faqat xavfsiz maydonlar: rol server tomonida tekshiriladi.
          data: {
            full_name: fullName,
            role,
            phone: phone ?? '',
            grade: normalizeGrade(grade) ?? '',
            region: region ?? '',
            school: school ?? '',
          },
        },
      });
      if (error) return { error: toMessage(error) };
      if (data.session?.user) {
        set({ session: data.session, user: data.session.user });
        const { profile } = await loadProfile(data.session.user.id);
        if (profile) set({ profile });
        /* Alohida onboarding oqimi olib tashlandi — ism, sinf, hudud va
           maktab ro'yxatdan o'tishda so'raladi. Shu bayroq o'sha ma'lumot
           yig'ilganini bildiradi (admin hisob-kitoblari shunga qaraydi). */
        if (profile && !profile.onboarding_completed) {
          await get().updateProfile({ onboarding_completed: true });
        }
        return { error: null };
      }
      // Email tasdiqlash yoqilgan — sessiya yo'q, foydalanuvchini aldamaymiz.
      return { error: null, needsConfirmation: true };
    } catch (err) {
      return { error: toMessage(err) };
    } finally {
      set({ loading: false });
    }
  },

  signIn: async (email, password) => {
    if (!isSupabaseConfigured) return { error: tr(OFFLINE_MESSAGE) };
    set({ loading: true });
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: toMessage(error) };
      if (data.session?.user) {
        set({ session: data.session, user: data.session.user });
        const { profile } = await loadProfile(data.session.user.id, 2);
        if (profile) set({ profile });
      }
      return { error: null };
    } catch (err) {
      return { error: toMessage(err) };
    } finally {
      set({ loading: false });
    }
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ user: null, session: null, profile: null });
  },

  requestPasswordReset: async email => {
    if (!isSupabaseConfigured) return { error: tr(OFFLINE_MESSAGE) };
    set({ loading: true });
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}${ROUTES.resetPassword}`,
      });
      if (error) return { error: toMessage(error) };
      return { error: null };
    } catch (err) {
      return { error: toMessage(err) };
    } finally {
      set({ loading: false });
    }
  },

  // Tasdiqlash havolasidan qaytgan token sessiyasi bilan parolni yangilaydi.
  completePasswordReset: async password => {
    if (!isSupabaseConfigured) return { error: tr(OFFLINE_MESSAGE) };
    set({ loading: true });
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) return { error: toMessage(error) };
      await get().fetchProfile();
      return { error: null };
    } catch (err) {
      return { error: toMessage(err) };
    } finally {
      set({ loading: false });
    }
  },

  updateProfile: async patch => {
    const { user } = get();
    if (!user) return { error: tr('Sessiya topilmadi') };
    const { data, error } = await supabase
      .from('profiles')
      .update(patch)
      .eq('id', user.id)
      .select('*')
      .maybeSingle();
    if (error) return { error: toMessage(error) };
    if (data) set({ profile: data as Profile });
    return { error: null };
  },

  fetchProfile: async () => {
    const { user } = get();
    if (!user) return;
    const { profile, failed } = await loadProfile(user.id, 1);
    if (profile) {
      set({ profile });
      return;
    }
    // So‘rov javob olmadi — keshlangan profil saqlanadi (vaqtinchalik uzilish
    // sahifani bo‘shatmasin). Qator rostdan yo‘q bo‘lsa — null: brauzerdagi
    // eski nusxaga tayanib himoyalangan bo‘limni ochmaymiz.
    if (failed) return;
    set({ profile: null });
  },

  initialize: async () => {
    if (!isSupabaseConfigured) {
      set({ initialized: true });
      return;
    }
    const { data: { session } } = await supabase.auth.getSession();
    set({ session, user: session?.user ?? null });
    if (session?.user) {
      // Sahifa yangilanganida qo'zg'ovchilar profil o'qilgandan keyin ishlashi
      // kerak — aks holda bo'sh profil bilan kirish sahifasiga haydaydi.
      const { profile, failed } = await loadProfile(session.user.id, 1);
      if (profile) set({ profile });
      else if (!failed) set({ profile: null });
    }
    set({ initialized: true });

    supabase.auth.onAuthStateChange((_event, nextSession) => {
      set({ session: nextSession, user: nextSession?.user ?? null });
      (async () => {
        if (nextSession?.user) {
          // Sessiya tiklanishida 6 marta qayta o'qish ortiqcha: profil triggeri
          // ro'yxatdan o'tishda allaqachon yaratilgan. Bitta o'qish yetarli.
          const { profile, failed } = await loadProfile(nextSession.user.id, 1);
          if (profile) set({ profile });
          // Qator rostdan yo'q (hisob o'chirilgan) — keshlangan profilni
          // ushlab turmaymiz. So'rov amalga oshmaganida eski qiymat qoladi.
          else if (!failed) set({ profile: null });
        } else {
          set({ profile: null });
        }
      })();
    });
  },
}));

export const roleLabel: Record<UserRole, string> = {
  student: "O'quvchi",
  teacher: "O'qituvchi",
  mentor: 'Mentor',
  admin: 'Admin',
  super_admin: 'Super admin',
  parent: 'Ota-ona',
};

/** Parol uchun oddiy, lekin halol kuch bahosi (0-4). */
export function passwordStrength(password: string): { score: number; label: string } {
  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 10) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score++;
  const labels = ['Juda zaif', 'Zaif', "O'rtacha darajada", 'Yaxshi', 'Kuchli'];
  return { score, label: tr(labels[score]) };
}

/**
 * Hisob almashganda brauzerda saqlanadigan xususiy bo'limlar (test javoblari,
 * kurs yozuvlari, ustoz qoralmalari) keyingi foydalanuvchiga aylantiriladi —
 * aks holda maktab kompyuterida ikkinchi kirgan o'quvchi birinchisini ko'radi.
 */
let lastUserId: string | null = useAuthStore.getState().user?.id ?? null;
useAuthStore.subscribe(state => {
  const next = state.user?.id ?? null;
  if (next === lastUserId) return;
  lastUserId = next;
  setCurrentUser(next);
});
