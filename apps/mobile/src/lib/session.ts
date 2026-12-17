import './storage';
import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';
import { normalizeGrade } from '@/config/locality';
import { SITE_URL } from './env';
import { supabase } from './supabase';

export interface Profile {
  id: string;
  full_name: string | null;
  role: string | null;
  avatar_url: string | null;
  city: string | null;
  grade: string | null;
  onboarding_completed: boolean | null;
}

type Status = 'loading' | 'anon' | 'auth';

interface SessionState {
  status: Status;
  user: User | null;
  profile: Profile | null;
  /** Sessiyani bir marta o'qiydi; keyingi chaqiruvlar takrorlanmaydi. */
  boot: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  signInWithPassword: (email: string, password: string) => Promise<string | null>;
  signUp: (
    fullName: string,
    email: string,
    password: string,
    grade?: string,
  ) => Promise<{ error: string | null; needsConfirm: boolean }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<string | null>;
}

async function readProfile(userId: string): Promise<Profile | null> {
  const { data } = await supabase
    .from('profiles')
    .select('id, full_name, role, avatar_url, city, grade, onboarding_completed')
    .eq('id', userId)
    .maybeSingle();
  return (data as Profile | null) ?? null;
}

export const useSession = create<SessionState>((set, get) => {
  let booted = false;

  const apply = (session: Session | null) => {
    const user = session?.user ?? null;
    set({ status: user ? 'auth' : 'anon', user });
    if (user) void get().refreshProfile();
    else set({ profile: null });
  };

  supabase.auth.onAuthStateChange((_event, session) => apply(session));

  return {
    status: 'loading',
    user: null,
    profile: null,

    async boot() {
      if (booted) return;
      booted = true;
      const { data } = await supabase.auth.getSession();
      apply(data.session);
    },

    async refreshProfile() {
      const user = get().user;
      if (!user) return;
      set({ profile: await readProfile(user.id) });
    },

    async signInWithPassword(email, password) {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (!error) return null;
      return error.message;
    },

    async signUp(fullName, email, password, grade) {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        // Rol server tomonida oq ro'yxatdan tekshiriladi; metadata — faqat
        // `handle_new_user()` triggersi o'qiydigan xavfsiz maydonlar.
        options: {
          data: {
            full_name: fullName.trim(),
            role: 'student',
            grade: normalizeGrade(grade) ?? '',
          },
        },
      });
      if (error) return { error: error.message, needsConfirm: false };
      if (data.session?.user) {
        // Mobil tanishtiruv slaydlari o'tildi — veb-dagi bayroq bilan bir xil
        // hisoblanadi, admin hisob-kitoblari shunga qaraydi.
        await supabase
          .from('profiles')
          .update({ onboarding_completed: true })
          .eq('id', data.session.user.id);
      }
      // PROD'da pochta tasdiqlash yoniq bo'lsa sessiya bo'sh qoladi —
      // foydalanuvchiga shu aytiladi, soxta «muvaffaqiyat» ko'rsatilmaydi.
      return { error: null, needsConfirm: !data.session };
    },

    async resetPassword(email) {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${SITE_URL}/kirish`,
      });
      return error ? error.message : null;
    },

    async signOut() {
      await supabase.auth.signOut();
      apply(null);
    },
  };
});
